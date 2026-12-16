import { expect, test } from "vitest";
import { buildDailySeries } from "@/lib/metrics";
import { normalizeUsage } from "@/lib/normalize";
import { available, chartPoint, sortServices } from "@/lib/presentation";
import { defaults, selectUsage } from "@/lib/selection";
import raw from "../data/service-usage.json";
import { single, usage } from "./fixtures/usage";

const data = normalizeUsage(raw);
function series(service = "") {
  const { rows, scope } = selectUsage(data, service);
  return buildDailySeries(rows, scope);
}

test("gaps and partial totals use the appropriate denominator", () => {
  const all = series();
  expect(all).toHaveLength(30);
  expect(chartPoint(all[8], "cost")).toMatchObject({
    valid: 7,
    expected: 8,
    note: "Missing or excluded cost",
  });
  expect(chartPoint(all[18], "requests")).toMatchObject({ valid: 7, expected: 8, note: "Partial traffic" });
  expect(chartPoint(series("search")[8], "cost").value).toBeNull();
  expect(chartPoint(series("web-gateway")[18], "requests").value).toBeNull();
  expect(chartPoint(series("media-resize")[4], "p95").value).toBeNull();
  expect(chartPoint(series("media-resize")[4], "requests").value).toBe(56975);
  expect(chartPoint(all[0], "rate").value).toBe(all[0].errorRate);
  expect(available("p95", 1)).toBe(true);
  expect(available("p95", 2)).toBe(false);
});
test("zero traffic is a point but has no rate", () => {
  const [d] = buildDailySeries([usage({ requests: 0, errors: 0, cost_usd: 0, p95_ms: 0 })], single);
  expect(chartPoint(d, "rate")).toMatchObject({ note: "No traffic", value: null });
  expect(chartPoint(d, "cost").value).toBe(0);
  expect(chartPoint(d, "p95").value).toBe(0);
});
test.each(["ascending", "descending"] as const)(
  "sorts raw numbers %s with nulls last and stable ties",
  (direction) => {
    const { groups } = selectUsage(data, { ...defaults(data.meta), from: "2026-10-19", to: "2026-10-19" });
    const before = structuredClone(groups);
    for (const key of ["requests", "errors", "errorRate", "knownCostCents", "endDateP95"] as const) {
      const sorted = sortServices(groups, { key, direction });
      expect(sorted.at(-1)?.service).toBe("web-gateway");
      const values = sorted.slice(0, -1).map((g) => g[key]!);
      expect(values).toEqual([...values].sort((a, b) => (direction === "ascending" ? a - b : b - a)));
    }
    const tied = sortServices(groups, { key: "coverage", direction })
      .filter((g) => g.coverage.complete)
      .map((g) => g.service);
    expect(tied).toEqual([...tied].sort());
    expect(sortServices(groups, { key: "service", direction })[0].service).toBe(
      direction === "ascending" ? "auth-api" : "web-gateway",
    );
    expect(sortServices(groups, { key: "region", direction }).at(-1)?.region).toBeNull();
    expect(groups).toEqual(before);
  },
);
