import { cents, count, date, latency, period, rate, usd } from "@/lib/formatting";
import { buildDailySeries } from "@/lib/metrics";
import type { UsageView } from "@/lib/selection";
import { issueTitles } from "@/lib/snapshot";
import type { Trends } from "@/lib/trends";
import type { Issue, RawEvidence, Snapshot, Usage } from "@/lib/types";
import { Reason, Rule, Weekly } from "./AttentionQueue";
import { DailyDataTable } from "./DailyDataTable";
import { Dialog } from "./ui/Dialog";

export type Investigation =
  { kind: "performance" | "service"; service: string } | { kind: "issue"; issue: Issue };
export type Investigate = (item: Investigation) => void;

function measurement(row: RawEvidence, key: keyof Usage) {
  const value = row[key];
  if (value == null) return "Unavailable";
  if (typeof value === "object") return "Invalid measurement";
  if (typeof value !== "number") return String(value);
  if (key === "cost_usd") return usd(value);
  return key === "p95_ms" ? latency(value) : count(value);
}

function Measurements({ row }: { row: RawEvidence }) {
  return (
    <dl>
      {(["service", "region", "requests", "errors", "p95_ms", "cost_usd"] as const).map((key, i) => (
        <div key={key}>
          <dt>{["Service", "Region", "Requests", "Errors", "P95", "Cost"][i]}</dt>
          <dd>{measurement(row, key)}</dd>
        </div>
      ))}
    </dl>
  );
}

function IssueEvidence({ issue, data }: { issue: Issue; data: Snapshot }) {
  const accepted = data.rows.find((r) => r.service === issue.service && r.date === issue.date);
  return (
    <>
      <h3>
        {issue.service ?? "Unknown service"} · {issue.date ? date(issue.date) : "Unknown date"}
      </h3>
      <p>{issue.message}</p>
      {issue.kind === "missing_day" && (
        <p>
          No accepted observation was supplied for this service-day. No traffic, cost or latency was
          estimated.
        </p>
      )}
      {issue.kind === "invalid_cost" && accepted && (
        <p>Traffic is included. The amount needs confirmation before it can count toward known spend.</p>
      )}
      {issue.kind === "missing_latency" && accepted && (
        <p>Valid traffic and cost measurements still contribute. No latency was estimated.</p>
      )}
      <div className="sources">
        {issue.sourceRows.map((position, i) => {
          const raw = issue.evidence?.[issue.kind === "duplicate" ? 0 : i];
          const status =
            issue.kind === "conflict"
              ? issue.retainedSourceRow === position
                ? "Retained"
                : "Quarantined"
              : issue.kind === "duplicate" && i
                ? "Duplicate removed"
                : "Original";
          return (
            <section key={position}>
              <strong>
                {status} · Row {position}
              </strong>
              {raw ? <Measurements row={raw} /> : <p>Original values unavailable</p>}
            </section>
          );
        })}
      </div>
      {accepted && (
        <section>
          <h3>Accepted service-day</h3>
          <Measurements row={accepted} />
        </section>
      )}
    </>
  );
}

type Props = { item: Investigation; data: Snapshot; view: UsageView; report: Trends; close: () => void };

export function EvidenceDialog({ item, data, view, report, close }: Props) {
  if (item.kind === "issue")
    return (
      <Dialog title={issueTitles[item.issue.kind]} description="Data quality evidence" close={close}>
        <IssueEvidence issue={item.issue} data={data} />
      </Dialog>
    );
  const g = view.groups.find((group) => group.service === item.service);
  const result = report.results.find((r) => r.service === item.service);
  if (!g || !result) return null;
  const performance = item.kind === "performance";
  const from = performance && result.status === "flagged" ? result.previous.from : view.scope.from;
  const days = buildDailySeries(view.rows, { from, to: view.scope.to, services: [g.service] });
  const issues = view.issues.filter((i) => i.service === g.service && i.date && i.date >= from);
  return (
    <Dialog
      title={g.service}
      description={performance ? "Error-rate increase" : "Service details"}
      close={close}
    >
      <p>
        {g.region ?? "Region unavailable"} · {period(view.scope)}
      </p>
      {!performance && (
        <dl>
          {Object.entries({
            Requests: count(g.requests),
            Errors: count(g.errors),
            "Error rate": rate(g.errorRate),
            "Known spend": cents(g.knownCostCents),
            "End-date P95": latency(g.endDateP95),
            "Days observed": g.coverage.observedServiceDays + " / " + g.coverage.expectedServiceDays,
            "Usable costs": g.coverage.cost.valid + " / " + g.coverage.expectedServiceDays,
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {result.status === "unavailable" ? (
        <p>
          Comparison unavailable. <Reason result={result} />
        </p>
      ) : (
        <>
          <Weekly comparison={result} />
          <p>
            {result.status === "flagged"
              ? "The increase meets the review threshold."
              : "Change below the review threshold."}{" "}
            Change equals recent rate minus previous rate.
          </p>
          <Rule />
        </>
      )}
      <h3>Daily evidence</h3>
      <DailyDataTable days={days} single />
      {issues.map((i) => (
        <p key={data.issues.indexOf(i)}>
          {date(i.date!)} · {i.message}
        </p>
      ))}
      <h3>Next check</h3>
      <p>
        Compare high-error days with latency readings and deployment logs. These measurements alone cannot
        establish a cause.
      </p>
    </Dialog>
  );
}
