import { calendar, dayCount } from "./dates";
import { usdToCents } from "./money";
import type {
  AggregateMetrics, Coverage, DailyMetricPoint, MeasurementAvailability,
  Selection, ServiceMetrics, Usage,
} from "./types";

function checkedAdd(total: number, amount: number): number {
  const sum = total + amount;
  if (!Number.isSafeInteger(sum)) throw new RangeError("Aggregate exceeds safe integer precision");
  return sum;
}

// Rates and availability use percentage units. Avoid an unsafe intermediate product.
function percent(part: number, total: number): number | null {
  if (!total) return null;
  return Number.isSafeInteger(part * 100) ? part * 100 / total : (part / total) * 100;
}

export function calculateErrorRate(errors: number, requests: number): number | null {
  if (!Number.isSafeInteger(requests) || !Number.isSafeInteger(errors) || errors < 0 || errors > requests) {
    throw new RangeError("Invalid traffic counts");
  }
  return percent(errors, requests);
}

function availability(valid: number, expected: number): MeasurementAvailability {
  return {
    valid, unavailable: expected - valid,
    percent: percent(valid, expected), complete: expected > 0 && valid === expected,
  };
}

function coverage(expected: number, observed: number, costs: number, latencies: number): Coverage {
  return {
    expectedServiceDays: expected, observedServiceDays: observed, missingServiceDays: expected - observed,
    percent: percent(observed, expected), complete: expected > 0 && observed === expected,
    cost: availability(costs, expected), latency: availability(latencies, expected),
  };
}

// All entry points take normalized snapshot rows. Fail loudly if uniqueness was lost.
function select(rows: readonly Usage[], selection: Selection) {
  const days = dayCount(selection);
  const services = new Set(selection.services);
  const seen = new Set<string>();
  const selected = rows.filter(row => {
    if (!services.has(row.service) || row.date < selection.from || row.date > selection.to) return false;
    const key = row.date + row.service;
    if (seen.has(key)) throw new RangeError("Duplicate service-day in normalized rows");
    seen.add(key);
    return true;
  });
  return { selected, services, days };
}

function summarize(rows: readonly Usage[], expected: number): AggregateMetrics {
  let requests = 0;
  let errors = 0;
  let cents = 0;
  let costs = 0;
  let latencies = 0;
  for (const row of rows) {
    requests = checkedAdd(requests, row.requests);
    errors = checkedAdd(errors, row.errors);
    if (row.p95_ms !== null) latencies++;
    if (row.cost_usd !== null) {
      const amount = usdToCents(row.cost_usd);
      if (amount === null) throw new RangeError("Invalid cost in normalized rows");
      cents = checkedAdd(cents, amount);
      costs++;
    }
  }
  return {
    requests: rows.length ? requests : null,
    errors: rows.length ? errors : null,
    errorRate: calculateErrorRate(errors, requests),
    knownCostCents: costs ? cents : null,
    coverage: coverage(expected, rows.length, costs, latencies),
  };
}

export function aggregateUsage(rows: readonly Usage[], selection: Selection): AggregateMetrics {
  const { selected, services, days } = select(rows, selection);
  return summarize(selected, services.size * days);
}

function group(rows: readonly Usage[], field: "date" | "service"): Map<string, Usage[]> {
  const groups = new Map<string, Usage[]>();
  for (const row of rows) {
    const key = row[field];
    const bucket = groups.get(key);
    if (bucket) bucket.push(row);
    else groups.set(key, [row]);
  }
  return groups;
}

export function buildDailySeries(rows: readonly Usage[], selection: Selection): DailyMetricPoint[] {
  const { selected, services } = select(rows, selection);
  const byDate = group(selected, "date");
  return calendar(selection).map(date => {
    const bucket = byDate.get(date) ?? [];
    return {
      date, ...summarize(bucket, services.size),
      p95_ms: services.size === 1 ? bucket[0]?.p95_ms ?? null : null,
    };
  });
}

function exactP95(rows: readonly Usage[], date: string): number | null {
  return rows.find(row => row.date === date)?.p95_ms ?? null;
}

export function getEndDateP95(rows: readonly Usage[], selection: Selection): number | null {
  const { selected, services } = select(rows, selection);
  return services.size === 1 ? exactP95(selected, selection.to) : null;
}

export function aggregateByService(rows: readonly Usage[], selection: Selection): ServiceMetrics[] {
  const { selected, services, days } = select(rows, selection);
  const byService = group(selected, "service");
  return [...services].sort().map(service => {
    const bucket = byService.get(service) ?? [];
    const regions = new Set(bucket.map(row => row.region));
    return {
      service, ...summarize(bucket, days),
      region: regions.size === 1 ? bucket[0].region : null,
      endDateP95: exactP95(bucket, selection.to),
    };
  });
}
