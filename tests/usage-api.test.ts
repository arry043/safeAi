import { afterEach, expect, test, vi } from "vitest";
import { GET } from "@/app/api/usage/route";
import * as loader from "@/lib/server/usage-loader";
import * as pipeline from "@/lib/normalize";
import { isIsoDate } from "@/lib/dates";
import { SERVICES, type Snapshot } from "@/lib/types";
import raw from "../data/service-usage.json";

vi.mock("server-only", () => ({}));
afterEach(() => { vi.restoreAllMocks(); });

async function snapshot(): Promise<Snapshot> {
  const response = await GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");
  return response.json();
}

test("GET returns the complete stable contract without modifying input", async () => {
  const before = await loader.loadUsage();
  const data = await snapshot();
  expect(Object.keys(data).sort()).toEqual(["issues", "meta", "rows"]);
  expect(data.meta).toEqual({
    from: "2026-10-01", to: "2026-10-30", services: SERVICES, rawCount: 241, acceptedCount: 239,
  });
  expect(new Set(data.meta.services).size).toBe(8);
  expect(data.rows).toHaveLength(data.meta.acceptedCount);
  expect(await snapshot()).toEqual(data);
  expect(await loader.loadUsage()).toEqual(before);
});

test("every accepted row matches independently audited positions in calendar order", async () => {
  const { rows } = await snapshot();
  const expected = raw.filter((_, i) => i !== 90 && i !== 151)
    .map(r => ({ ...r, cost_usd: r.cost_usd < 0 ? null : r.cost_usd }))
    .sort((a,b) => (a.date+a.service).localeCompare(b.date+b.service));
  expect(rows).toEqual(expected);
  expect(rows.every(r => isIsoDate(r.date) && SERVICES.includes(r.service)
    && Number.isSafeInteger(r.requests) && Number.isSafeInteger(r.errors)
    && r.errors >= 0 && r.errors <= r.requests)).toBe(true);
  expect(new Set(rows.map(r => r.date+r.service)).size).toBe(rows.length);
  expect(rows.filter(r => r.service === "payments-api" && ["2026-10-12","2026-10-19"].includes(r.date))
    .map(r => r.requests)).toEqual([92895,95398]);
});

test("issues retain source evidence and distinguish missing observations from field gaps", async () => {
  const { issues } = await snapshot();
  expect(issues.map(i => [i.kind,i.service,i.date,i.sourceRows])).toEqual([
    ["missing_latency","media-resize","2026-10-05",[38]],
    ["invalid_cost","search","2026-10-09",[67]],
    ["duplicate","payments-api","2026-10-12",[90,91]],
    ["missing_latency","auth-api","2026-10-15",[114]],
    ["conflict","payments-api","2026-10-19",[147,152]],
    ["missing_day","web-gateway","2026-10-19",[]],
  ]);
  expect(issues[1].evidence?.[0].cost_usd).toBe(-130.28);
  expect(issues[4].retainedSourceRow).toBe(147);
  for (const issue of issues) {
    expect(issue.message).toBeTruthy();
    expect(issue.evidence ?? []).toEqual([...new Set(issue.sourceRows.map(n => JSON.stringify(raw[n-1])))].map(s => JSON.parse(s)));
  }
});

test("preserves recorded zeros and strips unrelated fields", async () => {
  const zero = { requests: 0, errors: 0, cost_usd: 0, p95_ms: 0 };
  const row = { ...raw[0], ...zero, private: "secret" };
  vi.spyOn(loader,"loadUsage").mockResolvedValueOnce([row,row]);
  const data = await snapshot();
  expect(data.rows).toMatchObject([zero]);
  expect(JSON.stringify(data)).not.toContain("secret");
});

test.each(["read","structure","normalize","serialize"])("safe %s failure followed by recovery", async stage => {
  const error = new Error("/private/internal");
  if (stage === "read") vi.spyOn(loader,"loadUsage").mockRejectedValueOnce(error);
  if (stage === "structure") vi.spyOn(loader,"loadUsage").mockResolvedValueOnce({});
  if (stage === "normalize") vi.spyOn(pipeline,"normalizeUsage").mockImplementationOnce(() => { throw error; });
  if (stage === "serialize") vi.spyOn(Response,"json").mockImplementationOnce(() => { throw error; });
  const response = await GET();
  expect(response.status).toBe(500);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ error: { code: "DATA_UNAVAILABLE", message: "Usage data is unavailable." } });
  expect((await snapshot()).rows).toHaveLength(239);
});
