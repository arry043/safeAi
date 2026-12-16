import { useState } from "react";
import { ChartLine } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { date } from "@/lib/formatting";
import { buildDailySeries } from "@/lib/metrics";
import { available, chartPoint, metrics, metricKeys, type Metric } from "@/lib/presentation";
import type { UsageView } from "@/lib/selection";
import { DailyDataTable } from "./DailyDataTable";

type Props = { view: UsageView; metric: Metric; change: (metric: Metric) => void };
const tick = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function UsageChart({ view, metric, change }: Props) {
  const [table, setTable] = useState(false);
  const days = buildDailySeries(view.rows, view.scope);
  const single = view.scope.services.length === 1;
  const points = days.map((day) => chartPoint(day, metric));
  const { label, format } = metrics[metric];
  const messages = [...new Set(points.map((p) => p.note).filter(Boolean))];
  const valid = points.some((p) => p.value !== null);
  return (
    <section className="card trends stack" id="trends">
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
        <div className="plot">
          <ResponsiveContainer width="100%" height={272}>
            <LineChart
              data={points}
              accessibilityLayer
              title={label + " by date"}
              margin={{ top: 12, right: 22, left: 0, bottom: 4 }}
            >
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="date"
                tickFormatter={(iso) => tick.format(Date.parse(iso))}
                minTickGap={22}
                padding={{ left: 12, right: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                width={metric === "requests" ? 80 : 68}
                tickFormatter={format}
                tickLine={false}
                axisLine={false}
                allowDecimals={metric === "rate"}
              />
              <Tooltip
                filterNull={false}
                isAnimationActive={false}
                content={({ active, label: iso }) => {
                  const p = points.find((point) => point.date === iso);
                  return active && p ? (
                    <div className="card hint">
                      <strong>{date(p.date)}</strong>
                      <p>
                        {label} · {format(p.value)}
                      </p>
                      <p>
                        {p.valid} of {p.expected} reporting
                      </p>
                      {p.note && <p>{p.note}</p>}
                    </div>
                  ) : null;
                }}
              />
              <Line
                dataKey="value"
                type="linear"
                connectNulls={false}
                isAnimationActive={false}
                stroke="var(--primary)"
                strokeWidth={2.5}
                activeDot={{ r: 5 }}
                dot={({ cx, cy, payload }) => (
                  <circle
                    key={payload.date}
                    cx={cx}
                    cy={cy}
                    r={payload.value === null ? 0 : points.length === 1 || payload.note ? 5 : 2.5}
                    fill={payload.note ? "var(--warning)" : "var(--primary)"}
                  />
                )}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
