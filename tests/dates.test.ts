import { expect, test } from "vitest";
import { addDays, calendar, dayCount, isIsoDate } from "@/lib/dates";

test.each(["2026-02-30", "1900-02-29", "2026-13-01", "2026-00-01", "2026-10-00",
  "2026-10-32", "2026-1-01", "", "abc", "2026-10-01T00:00:00Z", null, 123])(
  "rejects invalid date %j", value => expect(isIsoDate(value)).toBe(false),
);

test("UTC arithmetic crosses leap days, year boundaries and DST", () => {
  expect(calendar({ from: "2000-02-28", to: "2000-03-01" }))
    .toEqual(["2000-02-28", "2000-02-29", "2000-03-01"]);
  expect(addDays("2025-01-01", -1)).toBe("2024-12-31");
  expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
  expect(dayCount({ from: "2026-10-31", to: "2026-11-02" })).toBe(3);
  expect(dayCount({ from: "2026-01-01", to: "2026-01-01" })).toBe(1);
});

test("invalid arithmetic fails explicitly", () => {
  expect(() => addDays("bad", 1)).toThrow(RangeError);
  expect(() => addDays("2026-01-01", 0.5)).toThrow(RangeError);
  expect(() => calendar({ from: "2026-01-02", to: "2026-01-01" })).toThrow(RangeError);
});
