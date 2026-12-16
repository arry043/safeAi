"use client";

import { dashboardUrl, parseDashboardParams } from "@/lib/params";
import { ViewActions } from "./ViewActions";
import { EvidenceDialog, type Investigation } from "./EvidenceDialog";
import { UsageChart } from "./UsageChart";
import { available } from "@/lib/presentation";
import { trends } from "@/lib/trends";
import { AttentionQueue } from "./AttentionQueue";
import { useEffect, useMemo, useState } from "react";
import { Filters } from "./Filters";
import Loading from "@/app/loading";

import { defaults, matchingServices, preset, selectUsage, type Filters as Applied } from "@/lib/selection";
import { isSnapshot } from "@/lib/snapshot";
import type { Snapshot } from "@/lib/types";
import { DataNotes } from "./DataNotes";
import { Overview } from "./Overview";
import { ServiceTable } from "./ServiceTable";

export function Dashboard() {
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Snapshot | "failed" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      if (signal.aborted) return;
      try {
        const response = await fetch("/api/usage", { signal });
        if (!response.ok) throw new Error();
        const snapshot: unknown = await response.json();
        if (!isSnapshot(snapshot)) throw new Error();
        if (!signal.aborted) setData(snapshot);
      } catch {
        if (!signal.aborted) setData("failed");
      }
    }
    // Let Strict Mode clean up its first effect before starting network work.
    queueMicrotask(load);
    return () => controller.abort();
  }, [attempt]);

  if (!data) return <Loading />;
  if (data === "failed")
    return (
      <div role="alert" className="card empty mt-8">
        <h1>Unable to load usage data</h1>
        <p>The service usage data could not be loaded. Please try again.</p>
        <button
          className="button primary"
          onClick={() => {
            setData(null);
            setAttempt((n) => n + 1);
          }}
        >
          Retry
        </button>
      </div>
    );

  return <Workspace data={data} />;
}

// Workspace mounts only after the browser has received and validated the snapshot.
function readLocation(data: Snapshot) {
  return parseDashboardParams(new URLSearchParams(window.location.search), data.meta);
}

function Workspace({ data }: { data: Snapshot }) {
  const [item, investigate] = useState<Investigation | null>(null);
  const [{ filters, warning }, setState] = useState(() => readLocation(data));
  const [draft, edit] = useState(() => preset(filters));
  const url = dashboardUrl(filters, data.meta, window.location.href);

  useEffect(() => {
    function restore() {
      const state = readLocation(data);
      setState(state);
      edit(preset(state.filters));
      investigate(null);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [data]);

  useEffect(() => {
    if (window.location.search !== new URL(url).search) {
      window.history.replaceState(null, "", url + window.location.hash);
    }
  }, [url]);

  function apply(patch: Partial<Applied>) {
    const next = { ...filters, ...patch };
    if (!available(next.metric, matchingServices(data.meta.services, next).length)) next.metric = "rate";
    const href = dashboardUrl(next, data.meta, window.location.href);
    if (href !== url) {
      if (Object.keys(patch).length === 1 && "q" in patch) window.history.replaceState(null, "", href);
      else window.history.pushState(null, "", href);
    }
    investigate(null);
    setState({ filters: next, warning: "" });
    if (patch.from || patch.to) edit(preset(next));
  }
  const reset = () => apply(defaults(data.meta));
  const view = useMemo(() => selectUsage(data, filters), [data, filters]);
  const report = useMemo(() => trends(view.rows, view.scope), [view]);
  const { totals, groups, issues, rows } = view;
  return (
    <div className="dashboard">
      <div className="intro">
        <div>
          <h1>Service overview</h1>
          <p className="mt-1">Monitor traffic, reliability and spend across your services.</p>
        </div>
        <ViewActions key={url} view={view} url={url} />
      </div>
      {warning && (
        <p role="status" className="incomplete">
          {warning}
        </p>
      )}
      <Filters bounds={data.meta} filters={filters} draft={draft} edit={edit} apply={apply} reset={reset} />
      <p className="sr-only" role="status">
        {groups.length} services, {rows.length} readings, {issues.length} issues
      </p>
      {!groups.length ? (
        <div className="card empty">
          <h2>No services found</h2>
          <p>Try another service name or clear your filters.</p>
          <button className="button" onClick={reset}>
            Reset filters
          </button>
        </div>
      ) : (
        !rows.length && (
          <div className="card empty">
            <h2>No readings for this period</h2>
            <p>No observations are available for the selected service and dates.</p>
            <div className="actions">
              <button className="button" onClick={() => apply(preset(data.meta))}>
                Reset dates
              </button>
              <a
                className="button"
                href="#notes"
                onClick={() => document.querySelector("details#notes")?.setAttribute("open", "")}
              >
                Review data notes
              </a>
            </div>
          </div>
        )
      )}
      {groups.length > 0 && <Overview totals={totals} />}
      {groups.length > 0 && <AttentionQueue report={report} issues={issues} investigate={investigate} />}
      {groups.length > 0 && (
        <UsageChart view={view} metric={filters.metric} change={(metric) => apply({ metric })} />
      )}
      <ServiceTable investigate={investigate} groups={groups} />
      {item && (
        <EvidenceDialog item={item} view={view} report={report} data={data} close={() => investigate(null)} />
      )}
      <DataNotes data={data} investigate={investigate} issues={issues} coverage={totals.coverage} />
    </div>
  );
}
