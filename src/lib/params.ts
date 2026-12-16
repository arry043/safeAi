import { available, metricKeys } from "./presentation";
import { defaults, matchingServices, rangeError, type Filters } from "./selection";
import type { Selection } from "./types";

export function parseDashboardParams(params: URLSearchParams, bounds: Selection) {
  const filters = defaults(bounds);
  const warnings: string[] = [];
  const keys = ["service", "from", "to", "q", "metric"];
  if (keys.some((key) => params.getAll(key).length > 1))
    warnings.push("Repeated filters use the first value.");
  const service = params.get("service");
  if (service && bounds.services.includes(service)) filters.service = service;
  else if (service) warnings.push("Unknown service. Showing all matching services.");
  filters.q = (params.get("q") ?? "").trim();
  const range = { from: params.get("from") ?? "", to: params.get("to") ?? "" };
  if (params.has("from") || params.has("to")) {
    const error = rangeError(range, bounds);
    if (error) warnings.push(error + " Showing the full period.");
    else Object.assign(filters, range);
  }
  const metric = metricKeys.find((key) => key === (params.get("metric") ?? "rate"));
  if (metric && available(metric, matchingServices(bounds.services, filters).length)) filters.metric = metric;
  else warnings.push("Metric unavailable for this selection. Showing error rate.");
  return { filters, warning: warnings.join(" ") };
}

export function serializeDashboardParams(filters: Filters, bounds: Selection) {
  const params = new URLSearchParams();
  if (filters.service) params.set("service", filters.service);
  if (filters.from !== bounds.from || filters.to !== bounds.to) {
    params.set("from", filters.from);
    params.set("to", filters.to);
  }
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.metric !== "rate") params.set("metric", filters.metric);
  return params.toString();
}

export function dashboardUrl(filters: Filters, bounds: Selection, href: string) {
  const url = new URL(href);
  url.search = serializeDashboardParams(filters, bounds);
  url.hash = "";
  return url.href;
}
