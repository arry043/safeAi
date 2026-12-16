import { useState } from "react";
import { columns, defaultSort, sortServices, type Column, type Sort } from "@/lib/presentation";
import type { Investigate } from "./EvidenceDialog";
import { ArrowDown, ArrowUp, ArrowUpDown, Table2 } from "lucide-react";
import { cents, count, latency, rate } from "@/lib/formatting";
import type { ServiceMetrics } from "@/lib/types";
import { Reading } from "./ui/Reading";

export function ServiceTable({
  groups,
  investigate,
}: {
  groups: ServiceMetrics[];
  investigate: Investigate;
}) {
  const [sort, setSort] = useState<Sort>(defaultSort);
  const ordered = sort === defaultSort ? groups : sortServices(groups, sort);
  return (
    <section className="card breakdown" id="breakdown">
      <h2>
        <Table2 size={19} aria-hidden />
        Service breakdown
        <span className="badge">
          {groups.length} {groups.length === 1 ? "service" : "services"}
        </span>
      </h2>
      <div
        className="table-wrap"
        tabIndex={0}
        role="region"
        aria-label="Service metrics, scroll horizontally for more columns"
      >
        <table aria-label="Service breakdown">
          <thead>
            <tr>
              {(Object.keys(columns) as Column[]).map((key) => {
                const active = sort.key === key;
                const Icon = !active ? ArrowUpDown : sort.direction === "ascending" ? ArrowUp : ArrowDown;
                return (
                  <th key={key} scope="col" aria-sort={active ? sort.direction : undefined}>
                    <button
                      onClick={() =>
                        setSort({
                          key,
                          direction: active && sort.direction === "ascending" ? "descending" : "ascending",
                        })
                      }
                    >
                      {columns[key]} <Icon size={13} aria-hidden />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {ordered.map((g) => {
              const c = g.coverage;
              return (
                <tr key={g.service}>
                  <th scope="row">
                    <button
                      className="link"
                      onClick={() => investigate({ kind: "service", service: g.service })}
                    >
                      {g.service}
                    </button>
                  </th>
                  <td>
                    <Reading value={g.region} />
                  </td>
                  <td>
                    <Reading value={count(g.requests)} />
                  </td>
                  <td>
                    <Reading value={count(g.errors)} />
                  </td>
                  <td>
                    <Reading value={rate(g.errorRate)} />
                  </td>
                  <td>
                    <Reading value={latency(g.endDateP95)} />
                  </td>
                  <td>
                    {!c.cost.complete && <span className="partial">Partial</span>}{" "}
                    <Reading value={cents(g.knownCostCents)} />
                  </td>
                  <td className={c.complete ? "" : "incomplete"}>
                    {!c.complete && <span className="sr-only">Incomplete coverage </span>}
                    {c.observedServiceDays} / {c.expectedServiceDays}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
