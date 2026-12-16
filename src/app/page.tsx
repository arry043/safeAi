import {
  ArrowLeftRight, CalendarDays, ChartNoAxesCombined, CircleAlert,
  CircleDollarSign, Globe2, ListChecks, Server, Table2,
} from "lucide-react";
import { Card } from "@/components/ui/Card";

const metrics = [
  { name: "Total requests", icon: ArrowLeftRight, detail: "Requests across services" },
  { name: "Error rate", icon: CircleAlert, detail: "Share of requests that failed" },
  { name: "Known spend", icon: CircleDollarSign, detail: "Reported costs in USD" },
];

const panels = [
  { name: "Performance trends", icon: ChartNoAxesCombined, detail: "Daily trends will appear once readings are available." },
  { name: "Service breakdown", icon: Table2, detail: "Traffic, errors and costs will be grouped by service." },
];

export default function Home() {
  return (
    <div className="dashboard">
      <div>
        <h1>Service Overview</h1>
        <p className="mt-1">Know what needs your attention.</p>
      </div>

      <section aria-label="Snapshot scope" className="scope">
        <h2 className="label">Snapshot</h2>
        <span><CalendarDays aria-hidden="true" />Oct 1–30, 2026</span>
        <span><Server aria-hidden="true" />8 services</span>
        <span><Globe2 aria-hidden="true" />4 regions</span>
        <p>Filters and metrics are unavailable in this preview.</p>
      </section>

      <div className="metrics">
        {metrics.map(({ name, icon: Icon, detail }) => (
          <Card key={name}>
            <h2 className="flex items-center justify-between">
              {name}
              <span className="tile"><Icon size={18} aria-hidden="true" /></span>
            </h2>
            <p className="value">
              <span aria-hidden="true">—</span>
              <span className="sr-only">Unavailable</span>
            </p>
            <p className="support">{detail}</p>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="flex items-center gap-2">
          <ListChecks size={20} aria-hidden="true" /> Needs attention
        </h2>
        <p className="mt-2">Automated checks for service regressions and data quality issues are unavailable in this preview.</p>
      </Card>

      <div className="panels">
        {panels.map(({ name, icon: Icon, detail }) => (
          <Card key={name}>
            <h2>{name}</h2>
            <div className="empty">
              <span className="illustration"><Icon size={28} aria-hidden="true" /></span>
              <p>{detail}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
