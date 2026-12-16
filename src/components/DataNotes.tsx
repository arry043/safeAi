import { ChevronDown, ListChecks } from "lucide-react";
import { useState } from "react";
import { coverage, date, usd } from "@/lib/formatting";
import { aggregateUsage } from "@/lib/metrics";
import { issueTitles } from "@/lib/snapshot";
import type { Coverage, Issue, Snapshot } from "@/lib/types";
import type { Investigate } from "./EvidenceDialog";

type Props = { data: Snapshot; issues: readonly Issue[]; coverage: Coverage; investigate: Investigate };

export function DataNotes({ data, issues, coverage: selected, investigate }: Props) {
  const [all, setAll] = useState(false);
  const c = all ? aggregateUsage(data.rows, data.meta).coverage : selected;
  const notes = all ? data.issues : issues;
  return (
    <details className="card notes" id="notes">
      <summary>
        <h2>
          <ListChecks size={20} aria-hidden />
          Data notes
          <span className="badge">
            {notes.length} {notes.length === 1 ? "issue" : "issues"}
          </span>
          <ChevronDown size={18} className="ml-auto" aria-hidden />
        </h2>
      </summary>
      <div className="actions">
        <strong>{all ? "Entire dataset" : "Current selection"}</strong>
        <button className="link" onClick={() => setAll(!all)}>
          {all ? "View current selection" : "View all data notes"}
        </button>
      </div>
      <p className="support">
        {all && (
          <>
            {data.meta.rawCount} original observations · {data.meta.acceptedCount} accepted.{" "}
          </>
        )}
        {coverage(c.observedServiceDays, c.expectedServiceDays)} service-days observed.{" "}
        {coverage(c.cost.valid, c.expectedServiceDays)} with valid costs.{" "}
        {coverage(c.latency.valid, c.expectedServiceDays)} service-days with valid latency.
      </p>
      {!notes.length && <p>No data issues recorded for this selection.</p>}
      <ul>
        {notes.map((i) => {
          const amount = i.evidence?.[0]?.cost_usd;
          return (
            <li key={data.issues.indexOf(i)}>
              <div>
                <strong>{i.service ?? "Unknown service"}</strong>
                <p className="support">{i.date ? date(i.date) : "Unknown date"}</p>
              </div>
              <div>
                <button className="link" onClick={() => investigate({ kind: "issue", issue: i })}>
                  {issueTitles[i.kind]}
                </button>
                {i.kind === "invalid_cost" &&
                  typeof amount === "number" &&
                  amount < 0 &&
                  " (" + usd(amount) + ")"}
                <p>{i.message}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
