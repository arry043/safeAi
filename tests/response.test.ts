import { expect, test } from "vitest";
import { isSnapshot } from "@/lib/snapshot";

test("rejects a calendar larger than the server can produce before allocating daily points", () => {
  const meta = { services: ["search"], from: "2026-01-01", to: "9999-12-31", rawCount: 0, acceptedCount: 0 };
  expect(isSnapshot({ meta, rows: [], issues: [] })).toBe(false);
});
