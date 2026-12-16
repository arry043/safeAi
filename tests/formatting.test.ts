import { expect, test } from "vitest";
import { pointChange, count, cents, rate, latency, date, period, usd } from "@/lib/formatting";

test("separators and units", () => {
  expect(count(44229319)).toBe("44,229,319");
  expect(cents(1671325)).toBe("$16,713.25");
  expect(usd(-130.28)).toBe("-$130.28");
  expect(latency(1389)).toBe("1,389 ms");
});

test("zero and unavailable are distinct", () => {
  for (const format of [count, cents, rate, latency, usd]) expect(format(null)).toBe("—");
  expect([count(0), cents(0), rate(0), latency(0)]).toEqual(["0","$0.00","0.00%","0 ms"]);
});

test("precision at small rates", () => {
  expect(rate(0.378748)).toBe("0.38%");
  expect(rate(0.001)).toBe("<0.01%");
  expect(rate(0.01)).toBe("0.01%");
});

test("calendar labels stay in UTC", () => {
  expect(date("2026-10-01")).toBe("October 1, 2026");
  expect(period({ from:"2026-10-01", to:"2026-10-30" })).toBe("October 1–30, 2026");
});

test("keeps the direction of changes below display precision", () => {
  expect(pointChange(0.00103)).toBe("Increase under 0.01");
  expect(pointChange(-0.001)).toBe("Decrease under 0.01");
  expect(pointChange(0)).toBe("0.00");
  expect(pointChange(1.85457)).toBe("+1.85");
});
