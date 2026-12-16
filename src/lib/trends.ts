import { addDays, calendar, dayCount } from "./dates";
import { aggregateUsage } from "./metrics";
import type { DateRange, Selection, Usage } from "./types";

export const THRESHOLD_PP = 0.5;
type Week = DateRange & { requests: number; errors: number; errorRate: number; observed: number };
type Unavailable = {
  service: string;
  status: "unavailable";
  reason:
    | "insufficient_days"
    | "missing_observations"
    | "duplicate_observations"
    | "zero_previous_traffic"
    | "zero_recent_traffic";
  dates: string[];
};
export type Comparison = {
  service: string;
  status: "flagged" | "below_threshold";
  previous: Week;
  recent: Week;
  change: number;
};

function week(rows: readonly Usage[], service: string, range: DateRange): Week | null {
  const { requests, errors, errorRate, coverage } = aggregateUsage(rows, { ...range, services: [service] });
  if (requests === null || errors === null || errorRate === null) return null;
  return { ...range, requests, errors, errorRate, observed: coverage.observedServiceDays };
}

// Compare rational changes exactly, even when subtracting two rounded binary floats would lose a tie.
function fraction(previous: Week, recent: Week) {
  const a = BigInt(previous.requests);
  const b = BigInt(recent.requests);
  return { numerator: 100n * (BigInt(recent.errors) * a - BigInt(previous.errors) * b), denominator: a * b };
}

function compare(rows: readonly Usage[], scope: Selection, service: string): Comparison | Unavailable {
  const unavailable = (reason: Unavailable["reason"], dates: string[] = []): Unavailable => ({
    service,
    status: "unavailable",
    reason,
    dates,
  });
  if (dayCount(scope) < 14) return unavailable("insufficient_days");
  const to = scope.to;
  const from = addDays(to, -13);
  const seen = new Set<string>();
  for (const row of rows) {
    if (row.service !== service || row.date < from || row.date > to) continue;
    if (seen.has(row.date)) return unavailable("duplicate_observations", [row.date]);
    seen.add(row.date);
  }
  const missing = calendar({ from, to }).filter((day) => !seen.has(day));
  if (missing.length) return unavailable("missing_observations", missing);
  const previous = week(rows, service, { from, to: addDays(to, -7) });
  if (!previous) return unavailable("zero_previous_traffic");
  const recent = week(rows, service, { from: addDays(to, -6), to });
  if (!recent) return unavailable("zero_recent_traffic");
  const { numerator, denominator } = fraction(previous, recent);
  const flagged = numerator * 100n >= BigInt(THRESHOLD_PP * 100) * denominator;
  return {
    service,
    previous,
    recent,
    change: Number(numerator) / Number(denominator),
    status: flagged ? "flagged" : "below_threshold",
  };
}

export function trends(rows: readonly Usage[], scope: Selection) {
  const results = scope.services.map((service) => compare(rows, scope, service));
  const eligible = results.filter((r) => r.status !== "unavailable");
  const unavailable = results.filter((r) => r.status === "unavailable");
  const flagged = eligible
    .filter((r) => r.status === "flagged")
    .sort((a, b) => {
      const x = fraction(a.previous, a.recent);
      const y = fraction(b.previous, b.recent);
      return (
        Number(y.numerator * x.denominator - x.numerator * y.denominator) ||
        a.service.localeCompare(b.service, "en")
      );
    });
  return { results, eligible, unavailable, flagged };
}

export type Trends = ReturnType<typeof trends>;
