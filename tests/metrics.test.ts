import { expect, test } from "vitest";
import {
  aggregateUsage, aggregateByService, buildDailySeries, calculateErrorRate, getEndDateP95,
} from "@/lib/metrics";
import { usdToCents } from "@/lib/money";
import { normalizeUsage } from "@/lib/normalize";
import { day, single, usage } from "./fixtures/usage";

const both = { ...single, services: ["beta", "alpha"] };
const range = { ...single, from: "2024-02-28", to: "2024-03-01" };
const beta = usage({ service: "beta", requests: 990, errors: 0, cost_usd: 0.2 });
const missing = { requests: null, errors: null, errorRate: null, knownCostCents: null };

test("weights traffic instead of averaging individual percentages", () => {
  expect(aggregateUsage([usage(), beta], both)).toMatchObject({
    requests: 1000, errors: 1, errorRate: 0.1, knownCostCents: 49,
    coverage: { expectedServiceDays: 2, observedServiceDays: 2, complete: true, percent: 100 },
  });
});

test("returns percentages without intermediate rounding", () => {
  expect(calculateErrorRate(1, 3)).toBe(100 / 3);
  expect(calculateErrorRate(10, 10)).toBe(100);
  expect(calculateErrorRate(0, 10)).toBe(0);
  expect(calculateErrorRate(0, 0)).toBeNull();
  expect(() => calculateErrorRate(1, 0)).toThrow(RangeError);
  expect(() => calculateErrorRate(NaN, Infinity)).toThrow(RangeError);
});

test("recorded zeros are available even when there is no rate", () => {
  const zero = usage({ requests: 0, errors: 0, p95_ms: 0, cost_usd: 0 });
  expect(buildDailySeries([zero], single)).toMatchObject([{
    date: day, requests: 0, errors: 0, p95_ms: 0, knownCostCents: 0, errorRate: null,
    coverage: { complete: true, cost: { valid: 1 }, latency: { valid: 1 } },
  }]);
  expect(getEndDateP95([zero], single)).toBe(0);
  expect(aggregateUsage([zero, { ...beta, cost_usd: 0 }], both).knownCostCents).toBe(0);
});

test("selects only requested identities and dates, counting each selected name once", () => {
  const input = [usage(), beta, usage({ date: range.from }), usage({ date: range.to })];
  expect(aggregateUsage(input, { ...single, services: ["alpha", "alpha"] })).toMatchObject({
    requests: 10, errors: 1, errorRate: 10, knownCostCents: 29, coverage: { expectedServiceDays: 1 },
  });
});

test("empty service selection has no denominator or data", () => {
  const none = { ...single, services: [] };
  expect(aggregateUsage([usage()], none)).toMatchObject({
    ...missing, coverage: { expectedServiceDays: 0, percent: null, complete: false, cost: { percent: null } },
  });
  expect(aggregateByService([usage()], none)).toEqual([]);
  expect(buildDailySeries([usage()], none)).toMatchObject([{ date: day, ...missing, p95_ms: null }]);
});

test("missing observations retain the selected denominator", () => {
  expect(aggregateUsage([], range)).toMatchObject({
    ...missing, coverage: { expectedServiceDays: 3, observedServiceDays: 0, missingServiceDays: 3, percent: 0 },
  });
});

test("all entry points reject reversed or malformed calendars and duplicate contributions", () => {
  for (const fn of [aggregateByService, aggregateUsage, buildDailySeries, getEndDateP95]) {
    expect(() => fn([], { ...range, from: range.to, to: range.from })).toThrow(RangeError);
    expect(() => fn([], { ...single, to: "2024-02-30" })).toThrow(RangeError);
    expect(() => fn([usage(), usage()], single)).toThrow(/Duplicate/);
  }
});

test("safe integer limits are enforced on traffic and financial totals", () => {
  const max = Number.MAX_SAFE_INTEGER;
  const high = usage({ requests: max, errors: max });
  expect(aggregateUsage([high], single)).toMatchObject({ requests: max, errors: max, errorRate: 100 });
  expect(() => aggregateUsage([high, beta], both)).toThrow(RangeError);
  const expensive = usage({ cost_usd: 90071992547409.9 });
  expect(aggregateUsage([expensive, { ...beta, cost_usd: 0.01 }], both).knownCostCents).toBe(max);
  expect(() => aggregateUsage([expensive, beta], both)).toThrow(RangeError);
});

test("decimal input is converted once per reading, including binary rounding traps", () => {
  expect([39.13, 98.34, 136.74, 0.29, 0.1, 0].map(usdToCents)).toEqual([3913, 9834, 13674, 29, 10, 0]);
  expect(aggregateUsage([usage({ cost_usd: 0.1 }), beta], both).knownCostCents).toBe(30);
  for (const bad of [0.001, 1.005, 0.1 + 0.2, 90071992547409.92, 1e-8, -1, NaN, Infinity, "4"]) {
    expect(usdToCents(bad)).toBeNull();
  }
  expect(() => aggregateUsage([usage({ cost_usd: -1 })], single)).toThrow(RangeError);
});

test("excluded spend does not invalidate traffic or latency", () => {
  const { rows } = normalizeUsage([usage({ cost_usd: -2 })], single);
  expect(aggregateUsage(rows, single)).toMatchObject({
    requests: 10, knownCostCents: null,
    coverage: { complete: true, cost: { valid: 0, unavailable: 1, complete: false }, latency: { complete: true } },
  });
});

test("a missing reading and a missing measure both affect availability", () => {
  const input = [usage({ p95_ms: null }), { ...beta, cost_usd: null }];
  const selection = { ...both, services: [...both.services, "gamma"] };
  expect(aggregateUsage(input, selection)).toMatchObject({
    requests: 1000, knownCostCents: 29,
    coverage: {
      observedServiceDays: 2, missingServiceDays: 1, percent: 200 / 3, complete: false,
      latency: { valid: 1, unavailable: 2, percent: 100 / 3, complete: false },
      cost: { valid: 1, unavailable: 2, percent: 100 / 3, complete: false },
    },
  });
  expect(aggregateUsage(input, both).coverage.complete).toBe(true);
});

test("daily calendar preserves both missing boundaries and valid single-service p95", () => {
  expect(buildDailySeries([usage()], range)).toMatchObject([
    { date: range.from, ...missing, p95_ms: null, coverage: { observedServiceDays: 0, expectedServiceDays: 1 } },
    { date: day, requests: 10, errors: 1, p95_ms: 25 },
    { date: range.to, ...missing, p95_ms: null },
  ]);
});

test("daily points preserve a middle gap and partial days without combining percentiles", () => {
  const selection = { ...range, services: both.services };
  const input = [usage({ date: range.to }), { ...beta, date: range.from }, usage({ date: range.from })];
  const points = buildDailySeries(input, selection);
  expect(points).toMatchObject([
    { date: range.from, requests: 1000, p95_ms: null, coverage: { complete: true } },
    { date: day, ...missing, p95_ms: null },
    { date: range.to, requests: 10, p95_ms: null, coverage: { complete: false, cost: { percent: 50 } } },
  ]);
  for (const key of ["requests", "errors", "knownCostCents"] as const) {
    expect(points.reduce((sum, p) => sum + (p[key] ?? 0), 0)).toBe(aggregateUsage(input, selection)[key]);
  }
});

test("the exact end observation determines latency without fallback", () => {
  const end = usage({ date: range.to, p95_ms: 3 });
  expect(getEndDateP95([end, usage()], range)).toBe(3);
  expect(getEndDateP95([usage()], range)).toBeNull();
  expect(getEndDateP95([usage(), { ...end, p95_ms: null }], range)).toBeNull();
  expect(getEndDateP95([usage(), beta], both)).toBeNull();
  expect(buildDailySeries([usage({ p95_ms: null })], single)[0].p95_ms).toBeNull();
});

test("service rows retain absent services, ambiguous regions and deterministic order", () => {
  const input = [beta, usage(), usage({ date: range.to, region: "west" })];
  const selection = { ...range, services: ["gamma", "beta", "alpha"] };
  const result = aggregateByService(input, selection);
  expect(result).toMatchObject([
    { service: "alpha", requests: 20, region: null, endDateP95: 25 },
    { service: "beta", requests: 990, region: "east", endDateP95: null },
    { service: "gamma", ...missing, region: null, endDateP95: null, coverage: { expectedServiceDays: 3 } },
  ]);
  expect(aggregateByService([...input].reverse(), selection)).toEqual(result);
});

test("day-level availability follows the measurement independently of traffic", () => {
  const readings = [usage({ cost_usd: null }), { ...beta, p95_ms: null }];
  expect(buildDailySeries(readings, both)).toMatchObject([{
    requests: 1000, errors: 1, knownCostCents: 20, p95_ms: null,
    coverage: { complete: true, cost: { complete: false, valid: 1 }, latency: { valid: 1 } },
  }]);
  expect(buildDailySeries(readings, single)).toMatchObject([{
    requests: 10, knownCostCents: null, p95_ms: 25, coverage: { complete: true, cost: { percent: 0 } },
  }]);
});
