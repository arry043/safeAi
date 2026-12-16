import { cents, count, latency, rate } from "./formatting";
import type { DailyMetricPoint, ServiceMetrics } from "./types";

export const metrics = {
  rate: { label: "Error rate", field: "errorRate", format: rate },
  requests: { label: "Requests", field: "requests", format: count },
  cost: { label: "Known spend", field: "knownCostCents", format: cents },
  p95: { label: "Daily P95", field: "p95_ms", format: latency },
} as const;
export type Metric = keyof typeof metrics;
export const metricKeys = Object.keys(metrics) as Metric[];
export const available = (metric: Metric, services: number) => metric !== "p95" || services === 1;

export function chartPoint(day: DailyMetricPoint, metric: Metric) {
  const c = day.coverage;
  const valid = metric === "cost" ? c.cost.valid : metric === "p95" ? c.latency.valid : c.observedServiceDays;
  const value = day[metrics[metric].field];
  const partial = valid < c.expectedServiceDays;
  const note = !c.observedServiceDays
    ? "No observation"
    : metric === "rate" && value === null
      ? "No traffic"
      : metric === "cost" && partial
        ? "Missing or excluded cost"
        : metric === "p95" && partial
          ? "Missing latency"
          : partial
            ? "Partial traffic"
            : "";
  return { date: day.date, value, valid, expected: c.expectedServiceDays, note };
}

export const columns = {
  service: "Service",
  region: "Region",
  requests: "Requests",
  errors: "Errors",
  errorRate: "Error rate",
  endDateP95: "End-date P95",
  knownCostCents: "Known spend",
  coverage: "Days observed",
};
export type Column = keyof typeof columns;
export type Sort = { key: Column; direction: "ascending" | "descending" };
export const defaultSort: Sort = { key: "errors", direction: "descending" };

export function sortServices(groups: readonly ServiceMetrics[], { key, direction } = defaultSort) {
  const read = (group: ServiceMetrics) => (key === "coverage" ? group.coverage.percent : group[key]);
  return [...groups].sort((a, b) => {
    const x = read(a),
      y = read(b);
    if ((x === null) !== (y === null)) return x === null ? 1 : -1;
    const delta =
      typeof x === "number" && typeof y === "number"
        ? x - y
        : String(x).localeCompare(String(y), "en", { sensitivity: "base" });
    return (direction === "ascending" ? delta : -delta) || a.service.localeCompare(b.service, "en");
  });
}
