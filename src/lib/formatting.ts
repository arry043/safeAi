import type { DateRange } from "./types";

const numbers = new Intl.NumberFormat("en-US");
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const percent = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dates = new Intl.DateTimeFormat("en-US", {
  month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
});

export const count = (n: number | null) => n === null ? "—" : numbers.format(n);
export const usd = (n: number | null) => n === null ? "—" : dollars.format(n);
export const cents = (n: number | null) => usd(n === null ? null : n / 100);
export const latency = (n: number | null) => n === null ? "—" : count(n) + " ms";
export const date = (iso: string) => dates.format(Date.parse(iso));
export const period = ({ from, to }: DateRange) =>
  dates.formatRange(Date.parse(from), Date.parse(to)).replace(/\s*–\s*/g, "–");
export const coverage = (valid: number, expected: number) => count(valid) + " of " + count(expected);

export function rate(n: number | null) {
  if (n === null) return "—";
  return n > 0 && n < 0.01 ? "<0.01%" : percent.format(n) + "%";
}

export function pointChange(n: number) {
  if (n !== 0 && Math.abs(n) < 0.01) return (n > 0 ? "Increase" : "Decrease") + " under 0.01";
  return (n > 0 ? "+" : "") + n.toFixed(2);
}
