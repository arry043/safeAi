import { useEffect, useRef, useState } from "react";
import { ChartLine } from "lucide-react";
import dynamic from "next/dynamic";
import { buildDailySeries } from "@/lib/metrics";
import { available, chartPoint, metrics, metricKeys, type Metric } from "@/lib/presentation";
import type { UsageView } from "@/lib/selection";
import { DailyDataTable } from "./DailyDataTable";

type Props = { view: UsageView; metric: Metric; change: (metric: Metric) => void };
const TrendPlot = dynamic(() => import("./TrendPlot"), {
  loading: () => <p className="support">Loading chart…</p>,
});

export function UsageChart({ view, metric, change }: Props) {
  const [table, setTable] = useState(false);
  const section = useRef<HTMLElement>(null);
  const [nearby, setNearby] = useState(
    () => typeof IntersectionObserver === "undefined" && typeof window !== "undefined",
  );
  useEffect(() => {
    if (!section.current || nearby) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNearby(true);
      },
      { rootMargin: "200px" },
    );
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [nearby]);
  const days = buildDailySeries(view.rows, view.scope);
  const single = view.scope.services.length === 1;
  const points = days.map((day) => chartPoint(day, metric));
  const { label } = metrics[metric];
  const messages = [...new Set(points.map((p) => p.note).filter(Boolean))];
  const valid = points.some((p) => p.value !== null);
  return (
    <section ref={section} className="card trends stack" id="trends">
      <div className="actions justify-between">
        <h2>
          <ChartLine size={19} aria-hidden />
          Performance trends
        </h2>
        <div className="actions toggle" role="group" aria-label="View">
          <button aria-pressed={!table} onClick={() => setTable(false)}>
            Chart
          </button>
          <button aria-pressed={table} onClick={() => setTable(true)}>
            Data table
          </button>
        </div>
      </div>
      <div className="actions toggle" role="group" aria-label="Chart metric">
        {metricKeys.map((key) => (
          <button
            key={key}
            aria-pressed={key === metric}
            disabled={!available(key, view.scope.services.length)}
            aria-describedby={key === "p95" && !single ? "p95-help" : undefined}
            onClick={() => change(key)}
          >
            {metrics[key].label}
          </button>
        ))}
      </div>
      {!single && (
        <p id="p95-help" className="support">
          Select one service to view daily P95 latency.
        </p>
      )}
      {messages.length > 0 && (
        <p className="incomplete">
          {messages.join(" · ")}.
          {!table && valid && points.some((p) => p.value === null) && " Gaps indicate unavailable values."}
          {!table &&
            points.some((p) => p.note && p.value !== null) &&
            " Larger amber points show partial totals."}
        </p>
      )}
      {table ? (
        <DailyDataTable days={days} single={single} />
      ) : !valid ? (
        <p className="empty">{label} unavailable for this period.</p>
      ) : (
        <div className="plot">{nearby && <TrendPlot points={points} metric={metric} />}</div>
      )}
    </section>
  );
}
