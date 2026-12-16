import type { Issue, Selection, Usage } from "./types";
import { usdToCents } from "./money";

const flags: Record<Issue["kind"], string> = {
  duplicate: "duplicate_removed",
  conflict: "conflict_quarantined",
  invalid_cost: "invalid_cost",
  missing_latency: "missing_latency",
  normalized_service: "normalized_service",
  invalid_row: "",
  missing_day: "",
};

function textCell(value: string) {
  // A leading apostrophe keeps formula-like text literal in spreadsheet readers.
  const safe = /^[\s\p{Cc}\p{Cf}]*[=+@-]/u.test(value) ? "'" + value : value;
  return /[",\r\n]|^\s|\s$/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe;
}

export function exportRows(rows: readonly Usage[], issues: readonly Issue[]) {
  const byDay = new Map<string, Set<string>>();
  for (const issue of issues) {
    const flag = flags[issue.kind];
    if (!flag || !issue.date || !issue.service) continue;
    const key = issue.date + issue.service;
    const values = byDay.get(key) ?? new Set<string>();
    values.add(flag);
    byDay.set(key, values);
  }
  return [...rows]
    .sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service, "en"))
    .map((row) => ({ row, flags: [...(byDay.get(row.date + row.service) ?? [])].sort() }));
}

export function serializeCsv(records: ReturnType<typeof exportRows>) {
  const lines = ["date,service,region,requests,errors,p95_ms,cost_usd,flags"];
  for (const { row, flags } of records) {
    const amount = usdToCents(row.cost_usd);
    const digits = String(amount).padStart(3, "0");
    const cost = amount === null ? "" : digits.slice(0, -2) + "." + digits.slice(-2);
    lines.push(
      [
        row.date,
        textCell(row.service),
        textCell(row.region),
        row.requests,
        row.errors,
        row.p95_ms ?? "",
        cost,
        textCell(flags.join("|")),
      ].join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}

export function filename({ services, from, to }: Selection) {
  const name = services.length === 1 ? services[0].replace(/[^a-z0-9_-]/gi, "-") : "services";
  return "pulse-" + name + "-" + from + "-to-" + to + ".csv";
}
