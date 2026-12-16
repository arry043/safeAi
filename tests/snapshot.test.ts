import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const bytes = readFileSync(new URL("../data/service-usage.json", import.meta.url));

test("the review snapshot matches the supplied bytes", () => {
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(
    "b819e48538d09905f4a7a8b7c9cafab2da390ae0dc642480c698ec87220412c3",
  );
});

test("every raw observation retains the seven source fields", () => {
  const rows: unknown = JSON.parse(bytes.toString("utf8"));
  if (!Array.isArray(rows)) throw new Error("Expected a snapshot array");
  expect(rows).toHaveLength(241);
  for (const row of rows) {
    expect(Object.keys(row).sort()).toEqual([
      "cost_usd", "date", "errors", "p95_ms", "region", "requests", "service",
    ]);
  }
});
