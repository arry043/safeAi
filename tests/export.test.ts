import { expect, test } from "vitest";
import { exportRows, filename, serializeCsv } from "@/lib/export";
import { normalizeUsage } from "@/lib/normalize";
import { defaults, preset, selectUsage } from "@/lib/selection";
import { usage } from "./fixtures/usage";
import raw from "../data/service-usage.json";

const data = normalizeUsage(raw);
const base = defaults(data.meta);
test("stable full snapshot and audited exclusions", () => {
  const records = exportRows([...data.rows].reverse(), data.issues);
  expect(records.map((x) => x.row)).toEqual(data.rows);
  expect(records).toHaveLength(239);
  const csv = serializeCsv(records);
  expect(csv.startsWith("date,service,region,requests,errors,p95_ms,cost_usd,flags\r\n")).toBe(true);
  expect(csv).toContain("2026-10-09,search,ap-southeast-1,273809,1695,248,,invalid_cost");
  expect(csv).toContain("95398,445,183,96.98,conflict_quarantined");
  expect(csv).toContain("92895,280,167,92.04,duplicate_removed");
  expect(csv).toContain(",,76.88,missing_latency");
  expect(csv).not.toContain("588035");
});
test("filtered and empty sets", () => {
  const view = selectUsage(data, { ...base, q: "SEARCH", ...preset(base, 7) });
  const records = exportRows(view.rows, view.issues);
  expect(records).toHaveLength(7);
  expect(filename(view.scope)).toBe("pulse-search-2026-10-24-to-2026-10-30.csv");
  expect(records.reduce((a, r) => a + r.row.requests, 0)).toBe(1564182);
  expect(exportRows([], data.issues)).toEqual([]);
});
test("quoted text, Unicode, CRLF, blank, multiple flags and numeric zeros", () => {
  const row = usage({ region: ' 東京,"west"\r\n ', requests: 0, errors: 0, p95_ms: 0, cost_usd: 0 });
  const issue = { ...data.issues[0], date: row.date, service: row.service };
  const records = exportRows([row], [issue, { ...issue, kind: "duplicate" }, issue]);
  expect(serializeCsv(records)).toContain(
    '" 東京,""west""\r\n ",0,0,0,0.00,duplicate_removed|missing_latency\r\n',
  );
});
test.each(["=1", "+cmd", "-1", "@value", " \t=1", "\u0001+1", "\u200B-2"])("formula prefix %s", (region) => {
  expect(serializeCsv(exportRows([usage({ region })], []))).toContain("'" + region);
});
