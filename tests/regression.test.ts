import { aggregateUsage, aggregateByService, buildDailySeries, getEndDateP95 } from "@/lib/metrics";
import { expect, test } from "vitest";
import raw from "../data/service-usage.json";
import { normalizeUsage } from "@/lib/normalize";

const { meta, rows, issues } = normalizeUsage(raw);

test("snapshot covers the eight expected identities and preserves measurement gaps", () => {
  expect(meta).toEqual({
    rawCount: 241, acceptedCount: 239, from: "2026-10-01", to: "2026-10-30",
    services: ["auth-api", "ledger", "media-resize", "notifications", "payments-api", "reports", "search", "web-gateway"],
  });
  expect(rows.filter(r => r.cost_usd !== null)).toHaveLength(238);
  expect(rows.filter(r => r.p95_ms !== null)).toHaveLength(237);
  expect(normalizeUsage([...raw].reverse()).rows).toEqual(rows);
  expect(JSON.parse(JSON.stringify({ meta, rows, issues }))).toEqual({ meta, rows, issues });
});

test("six issues identify the original positions and preserve source evidence", () => {
  expect(issues.map(i => [i.kind, i.service, i.date, i.sourceRows])).toEqual([
    ["missing_latency", "media-resize", "2026-10-05", [38]],
    ["invalid_cost", "search", "2026-10-09", [67]],
    ["duplicate", "payments-api", "2026-10-12", [90, 91]],
    ["missing_latency", "auth-api", "2026-10-15", [114]],
    ["conflict", "payments-api", "2026-10-19", [147, 152]],
    ["missing_day", "web-gateway", "2026-10-19", []],
  ]);
  expect(issues[1].evidence?.[0].cost_usd).toBe(-130.28);
  expect(issues[4]).toMatchObject({ retainedSourceRow: 147, evidence: [raw[146], raw[151]] });
  expect(issues[4].evidence?.[1]).toMatchObject({
    service: "Payments-API", requests: 588035, errors: 737, p95_ms: 46, cost_usd: 147.03,
  });
});

test("payments contributes once on each disputed date and gateway remains absent", () => {
  const payments = rows.filter(r => r.service === "payments-api" && ["2026-10-12", "2026-10-19"].includes(r.date));
  expect(payments).toMatchObject([
    { date: "2026-10-12", requests: 92895, errors: 280, p95_ms: 167, cost_usd: 92.04 },
    { date: "2026-10-19", requests: 95398, errors: 445, p95_ms: 183, cost_usd: 96.98 },
  ]);
  expect(rows.some(r => r.date === "2026-10-19" && r.service === "web-gateway")).toBe(false);
});

test("overall, daily and service results reconcile against independent totals", () => {
  const totals = aggregateUsage(rows, meta);
  expect(totals).toEqual({
    requests: 44229319, errors: 167518, errorRate: 0.37874876617476294, knownCostCents: 1671325,
    coverage: {
      observedServiceDays: 239, expectedServiceDays: 240, missingServiceDays: 1, percent: 23900 / 240, complete: false,
      cost: { valid: 238, unavailable: 2, percent: 23800 / 240, complete: false },
      latency: { valid: 237, unavailable: 3, percent: 98.75, complete: false },
    },
  });
  const daily = buildDailySeries(rows, meta);
  const groups = aggregateByService(rows, meta);
  expect(daily).toHaveLength(30);
  expect(groups).toHaveLength(8);
  expect(daily.every(p => p.p95_ms === null)).toBe(true);
  for (const key of ["requests", "errors", "knownCostCents"] as const) {
    expect(groups.reduce((sum, r) => sum + (r[key] ?? 0), 0)).toBe(totals[key]);
    expect(daily.reduce((sum, r) => sum + (r[key] ?? 0), 0)).toBe(totals[key]);
  }
});

function scope(service: string, from: string, to = from) {
  return { services: [service], from, to };
}

test("field-level gaps and the gateway absence have distinct effects", () => {
  expect(getEndDateP95(rows, scope("media-resize", "2026-10-05"))).toBeNull();
  expect(getEndDateP95(rows, scope("auth-api", "2026-10-15"))).toBeNull();
  expect(aggregateUsage(rows, scope("search", "2026-10-09"))).toMatchObject({
    requests: 273809, errors: 1695, knownCostCents: null,
  });
  expect(aggregateByService(rows, scope("web-gateway", "2026-10-19"))).toMatchObject([{
    requests: null, errors: null, knownCostCents: null, endDateP95: null,
    coverage: { observedServiceDays: 0, expectedServiceDays: 1 },
  }]);
});

test("search daily and weekly selections retain unrounded rates", () => {
  expect(buildDailySeries(rows, scope("search", "2026-10-30"))).toMatchObject([{
    requests: 276439, errors: 9911, p95_ms: 1389, knownCostCents: 13204,
  }]);
  expect(aggregateUsage(rows, scope("search", "2026-10-17", "2026-10-23"))).toMatchObject({
    requests: 1605568, errors: 13495, errorRate: 0.8405125164427791, knownCostCents: 79139,
  });
  expect(aggregateUsage(rows, scope("search", "2026-10-24", "2026-10-30"))).toMatchObject({
    requests: 1564182, errors: 42156, errorRate: 2.6950827972703943, knownCostCents: 78203,
  });
});
