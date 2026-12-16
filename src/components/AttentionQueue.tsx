import type { Investigate } from "./EvidenceDialog";
import type { Issue } from "@/lib/types";
import { issueTitles } from "@/lib/snapshot";
import { TrendingUp } from "lucide-react";
import { count, date, period, rate } from "@/lib/formatting";
import { THRESHOLD_PP, type Comparison, type Trends } from "@/lib/trends";

export function Reason({ result }: { result: Trends["unavailable"][number] }) {
  if (result.reason === "insufficient_days")
    return <>Select at least 14 complete days to compare weekly performance.</>;
  if (result.reason === "missing_observations")
    return <>Missing readings on {result.dates.map(date).join(", ")}.</>;
  if (result.reason === "duplicate_observations")
    return <>Duplicate readings on {result.dates.map(date).join(", ")}.</>;
  return (
    <>No recorded requests in the {result.reason === "zero_previous_traffic" ? "previous" : "recent"} week.</>
  );
}

export function Weekly({ comparison: c }: { comparison: Comparison }) {
  return (
    <>
      <h3>
        {c.service} error rate {c.status === "flagged" ? "increased" : "comparison"}
      </h3>
      <div className="actions">
        <strong className="rates">
          {rate(c.previous.errorRate)} → {rate(c.recent.errorRate)}
        </strong>
        <strong className={c.status === "flagged" ? "increase" : ""}>
          {c.change > 0 ? "+" : ""}
          {c.change.toFixed(2)} percentage points
        </strong>
      </div>
      <div className="weeks">
        {[c.previous, c.recent].map((w) => (
          <div key={w.from}>
            <strong>{period(w)}</strong>
            <p>
              {count(w.errors)} errors in {count(w.requests)} requests
            </p>
            <p>
              {rate(w.errorRate)} error rate · {w.observed}/7 days
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

export function Rule() {
  return (
    <p className="support">
      We flag increases of at least {THRESHOLD_PP.toFixed(2)} percentage points over the last 14 calendar
      days. We compare two complete seven-day periods using total errors divided by total requests.
    </p>
  );
}

type Props = { report: Trends; issues: readonly Issue[]; investigate: Investigate };

export function AttentionQueue({ report, issues, investigate }: Props) {
  const grouped = new Map<Issue["kind"], Issue[]>();
  for (const issue of issues) grouped.set(issue.kind, [...(grouped.get(issue.kind) ?? []), issue]);
  const review = (issue: Issue) => (
    <button
      className="link"
      key={issues.indexOf(issue)}
      onClick={() => investigate({ kind: "issue", issue })}
    >
      {issue.service} · {issue.date && date(issue.date)}
    </button>
  );
  const { flagged, eligible, unavailable, results } = report;
  const short = unavailable[0]?.reason === "insufficient_days";
  return (
    <section id="attention">
      <h2>
        <TrendingUp size={19} aria-hidden />
        Needs attention
      </h2>
      <p className="support">Changes and data issues worth reviewing.</p>
      <div className="queue">
        <div className={flagged.length ? "card flagged" : "card"}>
          <p className="label">
            Performance · {flagged.length} flagged · {eligible.length} of {results.length} eligible ·{" "}
            {unavailable.length} unavailable
          </p>
          {flagged.map((c) => (
            <article key={c.service}>
              <Weekly comparison={c} />
              <div className="actions">
                <button
                  className="button primary"
                  onClick={() => investigate({ kind: "performance", service: c.service })}
                >
                  Investigate {c.service}
                </button>
                <span className="support">Check latency and deployment logs.</span>
              </div>
            </article>
          ))}
          {!flagged.length && (
            <h3>
              {eligible.length ? "No significant error-rate increases detected." : "Comparison unavailable"}
            </h3>
          )}
          {short ? (
            <Reason result={unavailable[0]} />
          ) : (
            <>
              {unavailable.map((r) => (
                <p key={r.service}>
                  {r.service} · Comparison unavailable. <Reason result={r} />
                </p>
              ))}
              <Rule />
            </>
          )}
        </div>
        <div className="card quality">
          <p className="label">
            Data quality · {issues.length} {issues.length === 1 ? "issue" : "issues"}
          </p>
          {!issues.length && <p>No quality findings in this selection.</p>}
          {[...grouped].map(([kind, items]) =>
            items.length === 1 ? (
              <div key={kind}>
                <span className="issue-kind">{issueTitles[kind]}</span>
                {review(items[0])}
              </div>
            ) : (
              <details key={kind}>
                <summary>
                  {issueTitles[kind]} · {items.length} issues
                </summary>
                {items.map(review)}
              </details>
            ),
          )}
          <a
            className="link"
            href="#notes"
            onClick={() => document.querySelector("#notes")?.setAttribute("open", "")}
          >
            Review data notes
          </a>
        </div>
      </div>
    </section>
  );
}
