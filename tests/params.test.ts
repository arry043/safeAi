import { expect, test } from "vitest";
import { dashboardUrl, parseDashboardParams, serializeDashboardParams } from "@/lib/params";
import { defaults } from "@/lib/selection";
import { SERVICES } from "@/lib/types";

const bounds = { from: "2026-10-01", to: "2026-10-30", services: SERVICES };
const parse = (q: string) => parseDashboardParams(new URLSearchParams(q), bounds);
test("defaults and canonical URL", () => {
  expect(parse("").filters).toEqual(defaults(bounds));
  expect(dashboardUrl(defaults(bounds), bounds, "https://example.org/app?token=secret#notes")).toBe(
    "https://example.org/app",
  );
});
test.each([
  "service=bad",
  "from=2026-10-03",
  "to=2026-10-03",
  "from=oops&to=abc",
  "from=2026-10-03&to=2026-10-02",
  "from=2026-09-30&to=2026-10-02",
  "metric=x",
  "metric=p95",
])("repairs %s", (query) => {
  const result = parse(query + "&q=API");
  expect(result.warning).toBeTruthy();
  expect(result.filters).toEqual({ ...defaults(bounds), q: "API" });
});
test.each([
  "service=search&metric=p95",
  "q=+PAY+&metric=p95",
  "q=a%26b%2B%23%25&metric=cost",
  "from=2026-10-19&to=2026-10-19",
  "from=2026-10-24&to=2026-10-30&metric=requests",
])("round trip %s", (query) => {
  const result = parse(query);
  expect(result.warning).toBe("");
  expect(parse(serializeDashboardParams(result.filters, bounds))).toEqual(result);
});
test("first duplicate wins, query is trimmed and decoded", () => {
  const result = parse("service=search&service=ledger&q=+A%26B+");
  expect(result.warning).toBeTruthy();
  expect(result.filters).toMatchObject({ service: "search", q: "A&B" });
});
