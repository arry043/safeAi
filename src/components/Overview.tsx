import { ArrowLeftRight, CircleAlert, Wallet } from "lucide-react";
import { cents, count, coverage, rate } from "@/lib/formatting";
import type { AggregateMetrics } from "@/lib/types";
import { Card } from "./ui/Card";
import { Reading } from "./ui/Reading";

export function Overview({ totals }: { totals: AggregateMetrics }) {
  const { observedServiceDays, expectedServiceDays, cost } = totals.coverage;
  const metrics = [
    {
      title: "Total requests", icon: ArrowLeftRight, value: count(totals.requests),
      detail: coverage(observedServiceDays, expectedServiceDays) + " service-days reported",
      explanation: "Sum of recorded requests. Missing service-days are excluded.",
    },
    {
      title: "Error rate", icon: CircleAlert, value: rate(totals.errorRate),
      detail: totals.errors === null ? "Error count unavailable" : count(totals.errors) + " total errors",
      explanation: "Total errors divided by total requests, multiplied by 100. Unavailable without traffic.",
    },
    {
      title: "Known spend", icon: Wallet, value: cents(totals.knownCostCents),
      detail: coverage(cost.valid, expectedServiceDays) + " service-days with valid cost",
      explanation: "Sum of usable costs in USD. Missing and excluded amounts are omitted.",
      partial: !cost.complete,
    },
  ];
  return <div className="metrics">
    {metrics.map(({ title, icon: Icon, value, explanation, detail, partial }) =>
      <Card key={title}>
        <h2><span className="tile"><Icon size={18} aria-hidden /></span>{title}
          {partial && <span className="partial">Partial</span>}
        </h2>
        <p className="value"><Reading value={value} /></p>
        <p className="support">{detail}</p>
        <p className="sr-only">{explanation}</p>
      </Card>)}
  </div>;
}
