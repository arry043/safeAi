import type { DateRange } from "./types";

// Bound expansion of an untrusted date span before allocating missing-day issues.
export const MAX_SERVICE_DAYS = 100_000;
const DAY_MS = 86_400_000;

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().startsWith(value);
}

export function addDays(date: string, offset: number): string {
  if (!isIsoDate(date) || !Number.isSafeInteger(offset)) throw new RangeError("Invalid date or offset");
  const result = new Date(Date.parse(date) + offset * DAY_MS).toISOString();
  if (result.startsWith("+") || result.startsWith("-")) throw new RangeError("Date outside four-digit years");
  return result.slice(0, 10);
}

export function dayCount({ from, to }: DateRange): number {
  if (!isIsoDate(from) || !isIsoDate(to) || from > to) throw new RangeError("Invalid date range");
  return 1 + (Date.parse(to) - Date.parse(from)) / DAY_MS;
}

export function calendar(range: DateRange): string[] {
  return Array.from({ length: dayCount(range) }, (_, index) => addDays(range.from, index));
}
