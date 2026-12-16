import { sortServices, type Metric } from "./presentation";
import { addDays, dayCount, isIsoDate } from "./dates";
import { aggregateByService, aggregateUsage } from "./metrics";
import type { DateRange, Snapshot } from "./types";

export type Filters = DateRange & { service: string; q: string; metric: Metric };
export const defaults = ({ from, to }: DateRange): Filters => ({
  from,
  to,
  service: "",
  q: "",
  metric: "rate",
});

export function preset(bounds: DateRange, days?: 7 | 14): DateRange {
  const { from, to } = bounds;
  return { from: days && dayCount(bounds) > days ? addDays(to, 1 - days) : from, to };
}

export function rangeError({ from, to }: DateRange, bounds: DateRange) {
  if (!from || !to) return "Select both a start and end date.";
  if (!isIsoDate(from) || !isIsoDate(to)) return "Enter valid calendar dates.";
  if (from > to) return "The start date must be on or before the end date.";
  if (from < bounds.from || to > bounds.to) return "Choose dates within the available reporting period.";
  return "";
}

export function matchingServices(catalog: readonly string[], { service, q }: Filters) {
  const query = q.trim().toLowerCase();
  return catalog.filter((name) => (!service || name === service) && name.includes(query));
}

export function selectUsage(snapshot: Snapshot, input: Filters | string = "") {
  const filters = typeof input === "string" ? { ...defaults(snapshot.meta), service: input } : input;
  const { from, to, service } = filters;
  if (service && !snapshot.meta.services.includes(service)) throw new RangeError("Unknown service");
  const error = rangeError(filters, snapshot.meta);
  if (error) throw new RangeError(error);
  const services = matchingServices(snapshot.meta.services, filters);
  const scope = { from, to, services };
  const matches = (r: { service: string | null; date: string | null }) =>
    r.service !== null && services.includes(r.service) && r.date !== null && r.date >= from && r.date <= to;
  const rows = snapshot.rows.filter(matches);
  const issues = snapshot.issues.filter(matches);
  const totals = aggregateUsage(rows, scope);
  const groups = sortServices(aggregateByService(rows, scope));
  return { scope, rows, issues, totals, groups };
}

export type UsageView = ReturnType<typeof selectUsage>;
