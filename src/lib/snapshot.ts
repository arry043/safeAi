import { MAX_SERVICE_DAYS, dayCount, isIsoDate } from "./dates";
import { usdToCents } from "./money";
import type { Snapshot } from "./types";

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export const issueTitles = {
  conflict: "Conflicting observations", duplicate: "Duplicate observation",
  missing_day: "Missing observation", missing_latency: "Latency unavailable",
  invalid_cost: "Cost excluded", invalid_row: "Invalid observation",
  normalized_service: "Service name corrected",
} satisfies Record<Snapshot["issues"][number]["kind"], string>;

export function isSnapshot(value: unknown): value is Snapshot {
  if (!object(value) || !object(value.meta)) return false;
  const { rows, issues } = value;
  const { services, from, to, rawCount, acceptedCount } = value.meta;
  if (!Array.isArray(services) || !services.length || new Set(services).size !== services.length
    || !services.every(s => typeof s === "string" && s && s.trim().toLowerCase() === s)
    || !isIsoDate(from) || !isIsoDate(to) || from > to || !Array.isArray(rows)
    || dayCount({ from, to }) * services.length > MAX_SERVICE_DAYS
    || !count(rawCount) || rawCount < rows.length || acceptedCount !== rows.length
    || !Array.isArray(issues)) return false;

  const inRange = (d: unknown) => isIsoDate(d) && d >= from && d <= to;
  const position = (n: unknown) => count(n) && n > 0 && n <= rawCount;
  let previous = "";
  for (const row of rows) {
    if (!object(row) || !inRange(row.date) || !services.includes(row.service)
      || typeof row.region !== "string" || !row.region.trim()
      || !count(row.requests) || !count(row.errors) || row.errors > row.requests
      || (row.cost_usd !== null && usdToCents(row.cost_usd) === null)
      || (row.p95_ms !== null && !(typeof row.p95_ms === "number" && Number.isFinite(row.p95_ms) && row.p95_ms >= 0))) return false;
    const key = `${row.date}${row.service}`;
    if (key <= previous) return false;
    previous = key;
  }
  return issues.every(i => object(i) && typeof i.kind === "string" && Object.hasOwn(issueTitles, i.kind)
    && (i.date === null || inRange(i.date)) && (i.service === null || services.includes(i.service))
    && typeof i.message === "string" && Array.isArray(i.sourceRows) && i.sourceRows.every(position)
    && (i.retainedSourceRow === undefined || position(i.retainedSourceRow))
    && (i.evidence === undefined || (Array.isArray(i.evidence) && i.evidence.every(object))));
}
