import { expect, test } from "vitest";
import { calendar } from "@/lib/dates";
import { trends } from "@/lib/trends";
import { normalizeUsage } from "@/lib/normalize";
import { usage } from "./fixtures/usage";
import raw from "../data/service-usage.json";

const scope = { from: "2024-02-22", to: "2024-03-06", services: ["alpha"] };
const series = (errors = 600, service = "alpha") =>
  calendar(scope).map((date, i) =>
    usage({ date, service, requests: 100000, errors: i < 7 ? 100 : errors, cost_usd: null, p95_ms: null }),
  );

test.each([599, 600, 601, 100, 0])("exact threshold with %i recent errors per day", (n) => {
  const rows = series(n);
  const [c] = trends(rows, scope).eligible;
  expect(c.change).toBeCloseTo((n - 100) / 1000, 12);
  expect(c.status).toBe(n >= 600 ? "flagged" : "below_threshold");
});
test.each([scope.to, "2024-02-23"])("insufficient range %s", (from) => {
  expect(trends(series(), { ...scope, from }).unavailable[0].reason).toBe("insufficient_days");
});
test.each([0, 6, 13])("gap at %i", (index) => {
  const rows = series();
  const [missing] = rows.splice(index, 1);
  expect(trends(rows, scope).unavailable[0]).toMatchObject({
    reason: "missing_observations",
    dates: [missing.date],
  });
  rows.push(rows[0]);
  expect(trends(rows, scope).unavailable[0].reason).toBe("duplicate_observations");
});
test.each([true, false])("zero traffic in previous week %s", (previous) => {
  const rows = series().map((r, i) => (i < 7 === previous ? { ...r, requests: 0, errors: 0 } : r));
  expect(trends(rows, scope).unavailable[0].reason).toBe(
    previous ? "zero_previous_traffic" : "zero_recent_traffic",
  );
});
test("weighted rates and full precision ranking, ties and immutability", () => {
  const rows = [...series(600, "z"), ...series(601, "x"), ...series(600, "a")];
  const before = structuredClone(rows);
  expect(trends(rows, { ...scope, services: ["z", "x", "a"] }).flagged.map((r) => r.service)).toEqual([
    "x",
    "a",
    "z",
  ]);
  expect(rows).toEqual(before);
  expect(trends(rows, { ...scope, services: [] }).results).toEqual([]);
  const uneven = series();
  uneven[0] = { ...uneven[0], requests: 100 };
  expect(trends(uneven, scope).eligible[0].previous.errorRate).toBeCloseTo(70000 / 600100, 12);
});
test("only search flagged over final fortnight, gateway gap excluded", () => {
  const { rows, meta } = normalizeUsage(raw);
  const result = trends(rows, meta);
  expect(result.eligible).toHaveLength(7);
  expect(result.flagged).toMatchObject([
    {
      service: "search",
      previous: { from: "2026-10-17", to: "2026-10-23", requests: 1605568, errors: 13495 },
      recent: { from: "2026-10-24", to: "2026-10-30", requests: 1564182, errors: 42156 },
    },
  ]);
  expect(result.flagged[0].change).toBeCloseTo(1.8545702808276152, 12);
  expect(result.unavailable).toMatchObject([{ service: "web-gateway", dates: ["2026-10-19"] }]);
});
