import { expect, test } from "vitest";
import { DataUnavailableError, normalizeUsage } from "@/lib/normalize";
import { day, single, usage } from "./fixtures/usage";

const normalize = (input: unknown) => normalizeUsage(input, single);

test("invalid, empty and structurally unusable inputs fail at the snapshot boundary", () => {
  for (const value of [null, {}, "x", [], [null, {}, 1], [usage({ requests: -1 })]]) {
    expect(() => normalize(value)).toThrow(DataUnavailableError);
  }
});

test("malformed entries are isolated when usable observations exist", () => {
  const result = normalize([null, [], true, "x", 1, {}, usage()]);
  expect(result.rows).toEqual([usage()]);
  expect(result.issues.map(i => i.sourceRows)).toEqual([[1], [2], [3], [4], [5], [6]]);
  expect(result.issues.every(i => i.kind === "invalid_row")).toBe(true);
});

test.each([
  ["date", ["2024-02-30", "2023-02-29", null, "bad"]],
  ["service", ["", "  ", null, 7, "unknown"]],
  ["region", ["", " ", 7, null, undefined]],
  ["requests", [-1, 0.1, 2 ** 53, Infinity, NaN, "4", null]],
  ["errors", [-1, 0.1, 2 ** 53, Infinity, NaN, "4", null, 11]],
] as const)("quarantines invalid %s and retains only allowed evidence fields", (field, bad) => {
  for (const value of bad) {
    const result = normalize([usage(), { ...usage(), [field]: value, extra: "private" }]);
    expect(result.rows).toEqual([usage()]);
    expect(result.issues).toMatchObject([{ kind: "invalid_row", sourceRows: [2] }]);
    expect(JSON.stringify(result)).not.toContain("private");
  }
});

test("zero is a valid measurement and zero requests cannot have errors", () => {
  const zero = usage({ requests: 0, errors: 0, cost_usd: 0, p95_ms: 0 });
  const result = normalize([zero, usage({ requests: 0 })]);
  expect(result.rows).toEqual([zero]);
  expect(result.issues).toMatchObject([{ kind: "invalid_row", sourceRows: [2] }]);
});

test("separated copies with different key order contribute once", () => {
  const other = usage({ date: "2024-03-01" });
  const reversed = Object.fromEntries(Object.entries(usage()).reverse());
  const result = normalize([usage(), other, reversed, usage()]);
  expect(result.rows).toEqual([usage(), other]);
  expect(result.issues).toMatchObject([{ kind: "duplicate", sourceRows: [1, 3, 4], evidence: [usage()] }]);
});

test("absent, null, undefined, nonfinite and string readings remain distinct before repair", () => {
  const raw: Record<string, unknown> = { ...usage() };
  delete raw.p95_ms;
  const result = normalize([raw, ...[null, undefined, NaN, "NaN", Infinity, -1].map(p95_ms => ({ ...raw, p95_ms }))]);
  expect(result.rows).toEqual([]);
  expect(result.issues).toMatchObject([
    { kind: "conflict", sourceRows: [1, 2, 3, 4, 5, 6, 7] },
    { kind: "missing_day", sourceRows: [] },
  ]);
  expect(result.issues[0].evidence?.[0]).not.toHaveProperty("p95_ms");
  expect(result.issues[0].evidence?.[1].p95_ms).toBeNull();
});

test("normalizes a lone variant without losing its spelling", () => {
  const raw = usage({ service: " ALpHa " });
  const result = normalize([raw]);
  expect(result.rows).toEqual([usage()]);
  expect(result.issues).toMatchObject([{ kind: "normalized_service", evidence: [raw], sourceRows: [1] }]);
});

test("only a unique exact spelling wins, regardless of traffic or input order", () => {
  const variant = usage({ service: "Alpha", requests: 999 });
  const input = [variant, usage(), variant];
  for (const rows of [input, [usage(), variant, variant]]) {
    const result = normalize(rows);
    expect(result.rows).toEqual([usage()]);
    expect(result.issues[0]).toMatchObject({
      kind: "conflict", evidence: rows, sourceRows: [1, 2, 3],
      retainedSourceRow: rows.findIndex(r => r.service === "alpha") + 1,
    });
    expect(result.issues[1].kind).toBe("duplicate");
  }
});

test("ties and competing regions quarantine the entire group and cause a separate gap", () => {
  for (const pair of [
    [usage(), usage({ errors: 2 })],
    [usage({ service: "Alpha" }), usage({ service: "ALPHA", cost_usd: 1 })],
    [usage(), usage({ service: "Alpha", region: "west" })],
    [usage(), usage({ region: "west" })],
  ]) {
    const result = normalize(pair);
    expect(result.rows).toEqual([]);
    expect(result.issues).toMatchObject([
      { kind: "conflict", evidence: pair }, { kind: "missing_day", date: day, sourceRows: [] },
    ]);
    expect(result.issues[0]).not.toHaveProperty("retainedSourceRow");
  }
});

test.each(["p95_ms", "cost_usd"] as const)("isolates malformed %s with serializable evidence", field => {
  for (const value of [null, -1, "3", false, NaN, Infinity, {}, [], undefined]) {
    const result = normalize([{ ...usage(), [field]: value }]);
    expect(result.rows).toEqual([{ ...usage(), [field]: null }]);
    expect(result.issues).toMatchObject([{ kind: field === "p95_ms" ? "missing_latency" : "invalid_cost" }]);
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  }
});

test("missing optional fields keep traffic and produce distinct issues", () => {
  const { date, service, region, requests, errors } = usage();
  const result = normalize([{ date, service, region, requests, errors }]);
  expect(result.rows).toEqual([usage({ p95_ms: null, cost_usd: null })]);
  expect(result.issues.map(i => i.kind)).toEqual(["invalid_cost", "missing_latency"]);
});

test("excludes credits, fractional cents and unsafe amounts with original evidence", () => {
  for (const cost_usd of [-130.28, 1.005, 1e-7, Number.MAX_SAFE_INTEGER]) {
    const result = normalize([usage({ cost_usd })]);
    expect(result.rows[0]).toEqual(usage({ cost_usd: null }));
    expect(result.issues).toMatchObject([{ kind: "invalid_cost", evidence: [{ cost_usd }] }]);
  }
});

test("calendar includes rejected boundaries and services with no readings", () => {
  const result = normalizeUsage([
    usage({ date: "2024-02-28", requests: -1 }), usage(), usage({ date: "2024-03-01", errors: 99 }),
  ], { services: ["beta", "alpha"] });
  expect(result.meta).toMatchObject({ from: "2024-02-28", to: "2024-03-01", services: ["alpha", "beta"] });
  expect(result.issues.filter(i => i.kind === "missing_day").map(i => [i.date, i.service])).toEqual([
    ["2024-02-28", "alpha"], ["2024-02-28", "beta"], [day, "beta"],
    ["2024-03-01", "alpha"], ["2024-03-01", "beta"],
  ]);
});

test("explicit bounds expose missing first, middle and last days", () => {
  const range = { from: "2023-12-30", to: "2024-01-03" };
  const raw = [usage({ date: "2023-12-31" }), usage({ date: "2024-01-02" })];
  const result = normalizeUsage(raw, { ...single, range });
  expect(result.issues.map(i => i.date)).toEqual([range.from, "2024-01-01", range.to]);
  expect(() => normalizeUsage(raw, { ...single, range: single })).toThrow(RangeError);
  expect(() => normalizeUsage(raw, { range: { from: "0001-01-01", to: "9999-12-31" } })).toThrow(DataUnavailableError);
});

test("frozen inputs, repetition and permutation preserve business results and order", () => {
  const a = Object.freeze(usage({ cost_usd: -1 }));
  const b = Object.freeze(usage({ service: "beta", p95_ms: null }));
  const c = Object.freeze(usage({ date: "2024-03-01" }));
  const input = Object.freeze([c, b, a]);
  const run = (rows: readonly unknown[]) => normalizeUsage(rows, { services: ["beta", "alpha"] });
  const first = run(input);
  expect(run(input)).toEqual(first);
  expect(first.rows).toEqual([usage({ cost_usd: null }), b, c]);
  for (const rows of [[a, b, c], [b, c, a]]) {
    expect(run(rows).rows).toEqual(first.rows);
    expect(run(rows).issues.map(i => i.kind)).toEqual(["invalid_cost", "missing_latency", "missing_day"]);
  }
  expect(input[2].cost_usd).toBe(-1);
});

test("nested malformed measurements compare by content and never expose unrelated keys", () => {
  const a = Object.freeze({ ...usage(), cost_usd: Object.freeze({ x: 1, y: 2 }) });
  const b = { ...usage(), cost_usd: { y: 2, x: 1 } };
  const result = normalize([a, b]);
  expect(result.issues.map(i => i.kind)).toEqual(["duplicate", "invalid_cost"]);
  expect(result.issues[1].evidence?.[0].cost_usd).toEqual({ invalid: "object" });
  expect(normalize([a, { ...usage(), cost_usd: { x: 1 } }]).rows).toEqual([]);
});

test("pathological nesting and unusable snapshots report a safe error code", () => {
  let nested: unknown = 0;
  for (let level = 0; level < 50; level++) nested = [nested];
  for (const input of [[{ ...usage(), cost_usd: nested }], []]) {
    expect(() => normalize(input)).toThrow(expect.objectContaining({ code: "DATA_UNAVAILABLE" }));
  }
});
