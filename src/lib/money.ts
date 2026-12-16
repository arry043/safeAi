// Read decimal digits directly so values like 0.29 never pass through 28.999… cents.
export function usdToCents(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  const [whole, fraction = ""] = String(value).split(".");
  if (fraction.length > 2 || whole.includes("e")) return null;
  const cents = Number(whole + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}
