import { calendar, dayCount, isIsoDate } from "./dates";
import { usdToCents } from "./money";
import { SERVICES, type DateRange, type Issue, type RawEvidence, type Snapshot, type Usage } from "./types";

type Options = { services?: readonly string[]; range?: DateRange };
type Raw = Record<string, unknown>;
type Candidate = {
  raw: Raw;
  positions: number[];
  core: Omit<Usage, "cost_usd" | "p95_ms">;
};

const fields = ["date", "service", "region", "requests", "errors", "p95_ms", "cost_usd"] as const;
// Bound expansion of an untrusted date span before allocating missing-day issues.
const MAX_SERVICE_DAYS = 100_000;
const MAX_FIELD_DEPTH = 32;

export class DataUnavailableError extends Error {
  readonly code = "DATA_UNAVAILABLE";
  constructor() {
    super("Usage data is unavailable.");
  }
}

function record(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function evidence(raw: Raw): RawEvidence {
  const result: RawEvidence = {};
  for (const field of fields) {
    if (!Object.hasOwn(raw, field)) continue;
    const value = raw[field];
    if (value === null || typeof value === "string" || typeof value === "boolean") {
      result[field] = value;
    } else if (typeof value === "number") {
      result[field] = Number.isFinite(value) ? value : { invalid: String(value) };
    } else {
      result[field] = { invalid: Array.isArray(value) ? "array" : typeof value };
    }
  }
  return result;
}

// Preserve type and presence before any repair. Sort nested malformed JSON keys too.
function signature(value: unknown, depth = 0): unknown {
  if (depth > MAX_FIELD_DEPTH) throw new DataUnavailableError();
  if (Array.isArray(value)) return ["array", value.map(item => signature(item, depth + 1))];
  if (record(value)) return ["object", Object.keys(value).sort().map(k => [k, signature(value[k], depth + 1)])];
  return [typeof value, String(value)];
}

function originalKey(raw: Raw): string {
  return JSON.stringify(fields.map(k => Object.hasOwn(raw, k) ? signature(raw[k]) : ["missing"]));
}

function validate(value: unknown, position: number, services: Set<string>, issues: Issue[]): Candidate | null {
  const raw = record(value) ? value : {};
  const { date, service, region, requests, errors } = raw;
  const name = typeof service === "string" ? service.trim().toLowerCase() : "";
  const canonical = services.has(name) ? name : null;

  function reject(reason: string): null {
    issues.push({
      kind: "invalid_row", service: canonical, date: isIsoDate(date) ? date : null,
      sourceRows: [position], evidence: [evidence(raw)], message: reason + " Row excluded.",
    });
    return null;
  }

  if (!record(value)) return reject("Expected an observation object.");
  if (!isIsoDate(date)) return reject("Invalid calendar date.");
  if (!canonical) return reject("Missing or unknown service.");
  if (typeof region !== "string" || !region.trim()) return reject("Missing or invalid region.");
  if (!count(requests)) return reject("Invalid request count.");
  if (!count(errors) || errors > requests) return reject("Invalid error count or more errors than requests.");
  return {
    raw, positions: [position],
    core: { date, service: canonical, region: region.trim(), requests, errors },
  };
}

function resolve(candidates: Candidate[], issues: Issue[]): Candidate | undefined {
  const [first] = candidates;
  const { date, service } = first.core;
  for (const item of candidates) {
    if (item.positions.length > 1) {
      issues.push({
        kind: "duplicate", date, service, sourceRows: item.positions,
        evidence: [evidence(item.raw)],
        message: candidates.length === 1
          ? "Counted this observation once. Additional copies match all seven fields."
          : "Identical copies reduced to one candidate before conflict resolution.",
      });
    }
  }
  if (candidates.length === 1) return first;

  const regions = new Set(candidates.map(item => item.core.region));
  const exact = candidates.filter(item => item.raw.service === service);
  const retained = regions.size === 1 && exact.length === 1 ? exact[0] : undefined;
  const sources = candidates.flatMap(item => item.positions.map(position => ({ position, raw: item.raw })))
    .sort((a, b) => a.position - b.position);
  issues.push({
    kind: "conflict", date, service,
    sourceRows: sources.map(item => item.position),
    evidence: sources.map(item => evidence(item.raw)),
    ...(retained && { retainedSourceRow: retained.positions[0] }),
    message: retained
      ? "Kept the unique exact service spelling. Other readings need attribution review."
      : regions.size > 1
        ? "Competing regions under a single-region contract. All readings quarantined."
        : "No unique canonical reading. All candidates quarantined pending review.",
  });
  return retained;
}

function measurements({ raw, core, positions }: Candidate, issues: Issue[]): Usage {
  const context = {
    date: core.date, service: core.service, sourceRows: positions, evidence: [evidence(raw)],
  };
  if (raw.service !== core.service) {
    issues.push({ ...context, kind: "normalized_service", message: "Matched the service after trimming and lowercasing." });
  }
  const latency = raw.p95_ms;
  const cost = raw.cost_usd;
  const p95_ms = typeof latency === "number" && Number.isFinite(latency) && latency >= 0 ? latency : null;
  const cost_usd = typeof cost === "number" && usdToCents(cost) !== null ? cost : null;
  if (p95_ms === null) {
    issues.push({ ...context, kind: "missing_latency", message: "Missing or invalid p95. Kept traffic and left latency unavailable." });
  }
  if (cost_usd === null) {
    issues.push({
      ...context, kind: "invalid_cost",
      message: typeof cost === "number" && cost < 0
        ? "Negative amount may be a credit. Excluded from spend pending confirmation."
        : "Missing, invalid or unsafe whole-cent amount. Excluded only the cost.",
    });
  }
  return { ...core, p95_ms, cost_usd };
}

function serviceDayKey(date: string, service: string): string {
  return date + "/" + service;
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function normalizeUsage(input: unknown, options: Options = {}): Snapshot {
  if (!Array.isArray(input) || !input.length) throw new DataUnavailableError();
  const catalog = new Set(options.services ?? SERVICES);
  if (!catalog.size || [...catalog].some(s => !s || s !== s.trim().toLowerCase())) {
    throw new RangeError("Expected canonical service names");
  }
  const services = [...catalog].sort();
  const issues: Issue[] = [];
  const groups = new Map<string, Map<string, Candidate>>();
  const dates: string[] = [];

  for (const [index, value] of input.entries()) {
    if (record(value) && isIsoDate(value.date)) dates.push(value.date);
    const item = validate(value, index + 1, catalog, issues);
    if (!item) continue;
    const key = serviceDayKey(item.core.date, item.core.service);
    const group = groups.get(key) ?? new Map<string, Candidate>();
    const identity = originalKey(item.raw);
    const copy = group.get(identity);
    if (copy) copy.positions.push(index + 1);
    else group.set(identity, item);
    groups.set(key, group);
  }
  if (!groups.size) throw new DataUnavailableError();
  dates.sort();
  const range = options.range ?? { from: dates[0], to: dates[dates.length - 1] };
  if (dayCount(range) * services.length > MAX_SERVICE_DAYS) throw new DataUnavailableError();
  if (range.from > dates[0] || range.to < dates[dates.length - 1]) {
    throw new RangeError("Expected calendar must include all source dates");
  }

  // Traversing the independent calendar also orders accepted rows by date and service.
  const rows: Usage[] = [];
  for (const date of calendar(range)) {
    for (const service of services) {
      const group = groups.get(serviceDayKey(date, service));
      const kept = group && resolve([...group.values()], issues);
      if (kept) rows.push(measurements(kept, issues));
      else issues.push({
        kind: "missing_day", date, service, sourceRows: [],
        message: "No accepted reading. Traffic and measurements remain unknown.",
      });
    }
  }
  issues.sort((a, b) => compare(a.date ?? "", b.date ?? "")
    || compare(a.service ?? "", b.service ?? "") || compare(a.kind, b.kind)
    || compare(a.message, b.message) || compare(JSON.stringify(a.evidence ?? []), JSON.stringify(b.evidence ?? []))
    || (a.sourceRows[0] ?? 0) - (b.sourceRows[0] ?? 0));
  return {
    meta: { from: range.from, to: range.to, services, rawCount: input.length, acceptedCount: rows.length },
    rows, issues,
  };
}
