import { cents, count, date, latency, rate } from "@/lib/formatting";
import type { DailyMetricPoint } from "@/lib/types";
import { Reading } from "./ui/Reading";

export function DailyDataTable({ days, single }: { days: DailyMetricPoint[]; single: boolean }) {
  return (
    <div className="table-wrap daily" tabIndex={0} role="region" aria-label="Daily measurements">
      <table aria-label="Daily readings">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Requests</th>
            <th scope="col">Errors</th>
            <th scope="col">Error rate</th>
            {single && <th scope="col">P95</th>}
            <th scope="col">Known spend</th>
            <th scope="col">Services reporting</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{date(d.date)}</th>
              <td>
                <Reading value={count(d.requests)} />
              </td>
              <td>
                <Reading value={count(d.errors)} />
              </td>
              <td>
                <Reading value={rate(d.errorRate)} />
              </td>
              {single && (
                <td>
                  <Reading value={latency(d.p95_ms)} />
                </td>
              )}
              <td>
                <Reading value={cents(d.knownCostCents)} />
                {!d.coverage.cost.complete && (
                  <span className="partial">
                    Costs {d.coverage.cost.valid}/{d.coverage.expectedServiceDays}
                  </span>
                )}
              </td>
              <td>
                {!d.coverage.complete && <span className="partial">Incomplete</span>}{" "}
                {d.coverage.observedServiceDays}/{d.coverage.expectedServiceDays}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
