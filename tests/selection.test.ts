import { expect, test } from "vitest";
import { selectUsage } from "@/lib/selection";
import { normalizeUsage } from "@/lib/normalize";
import raw from "../data/service-usage.json";

const data = normalizeUsage(raw);

test("all services and reset preserve the snapshot", () => {
  const before = structuredClone(data);
  const all = selectUsage(data);
  expect(all.groups).toHaveLength(8);
  expect(all.rows).toHaveLength(239);
  expect(all.issues).toHaveLength(6);
  selectUsage(data, "search");
  expect(selectUsage(data, "")).toEqual(all);
  expect(data).toEqual(before);
  expect(() => selectUsage(data, "unknown")).toThrow(RangeError);
});

test.each([
  ["auth-api", 1],
  ["ledger", 0],
  ["notifications", 0],
  ["payments-api", 2],
  ["media-resize", 1],
  ["reports", 0],
  ["search", 1],
  ["web-gateway", 1],
] as const)("keeps the full calendar for %s", (service, n) => {
  const view = selectUsage(data, service);
  expect(view.scope).toEqual({ services: [service], from: "2026-10-01", to: "2026-10-30" });
  expect(view.rows).toHaveLength(service === "web-gateway" ? 29 : 30);
  expect(view.rows.every((r) => r.service === service)).toBe(true);
  expect(view.issues).toHaveLength(n);
  expect(view.issues.every((i) => i.service === service)).toBe(true);
  expect(view.totals.coverage.expectedServiceDays).toBe(30);
  if (service === "web-gateway") expect(view.issues[0].kind).toBe("missing_day");
});

test("ties use canonical names and missing errors come last", () => {
  const rows = data.rows
    .slice(0, 2)
    .reverse()
    .map((r) => ({ ...r, errors: 0 }));
  expect(selectUsage({ ...data, rows }).groups.map((g) => g.service)).toEqual(data.meta.services);
});

import { defaults, preset, rangeError } from "@/lib/selection";
import { dayCount } from "@/lib/dates";
const base = defaults(data.meta);
test.each([7, 14] as const)("anchors %i days to the last date", (days) => {
  const range = preset(base, days);
  expect(dayCount(range)).toBe(days);
  expect(range.to).toBe("2026-10-30");
  expect(range.from).toBe(days === 7 ? "2026-10-24" : "2026-10-17");
  expect(preset({ from: "2024-02-29", to: "2024-03-02" }, days).from).toBe("2024-02-29");
});
test.each([
  ["", "30"],
  ["01", ""],
  ["02", "01"],
  ["01", "31"],
  ["00", "30"],
  ["01", "32"],
])("rejects %s to %s", (a, b) => {
  const range = { from: a && "2026-10-" + a, to: b && "2026-10-" + b };
  expect(rangeError(range, base)).toBeTruthy();
  expect(() => selectUsage(data, { ...base, ...range })).toThrow();
});
test("intersects service and trimmed query before selecting observations", () => {
  expect(selectUsage(data, { ...base, q: " API " }).scope.services).toEqual(["auth-api", "payments-api"]);
  expect(selectUsage(data, { ...base, q: "PAY", service: "payments-api" }).rows).toHaveLength(30);
  expect(selectUsage(data, { ...base, q: "auth", service: "ledger" }).groups).toEqual([]);
});
test("includes both boundaries and preserves quality issues on absent days", () => {
  const day = "2026-10-19";
  const empty = selectUsage(data, { ...base, from: day, to: day, service: "web-gateway" });
  expect(empty.rows).toHaveLength(0);
  expect(empty.issues.map((i) => i.kind)).toEqual(["missing_day"]);
  expect(empty.totals).toMatchObject({ requests: null, coverage: { expectedServiceDays: 1 } });
  expect(selectUsage(data, { ...base, from: base.to, service: "search" }).groups[0]).toMatchObject({
    requests: 276439,
    errors: 9911,
    endDateP95: 1389,
  });
  expect(selectUsage(data, { ...base, ...preset(base, 7) }).rows).toHaveLength(56);
});
