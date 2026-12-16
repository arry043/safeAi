import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { date } from "@/lib/formatting";
import { metrics, type chartPoint, type Metric } from "@/lib/presentation";
const tick = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export default function TrendPlot({
  points,
  metric,
}: {
  points: ReturnType<typeof chartPoint>[];
  metric: Metric;
}) {
  const { label, format } = metrics[metric];
  return (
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
  );
}
