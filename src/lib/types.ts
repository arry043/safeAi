export const SERVICES = Object.freeze([
  "auth-api", "ledger", "media-resize", "notifications",
  "payments-api", "reports", "search", "web-gateway",
]);

export type DateRange = Readonly<{ from: string; to: string }>;
export type Selection = DateRange & { readonly services: readonly string[] };

export type Usage = Readonly<{
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number | null;
}>;

type EvidenceValue = string | number | boolean | null | { invalid: string };
export type RawEvidence = Partial<Record<keyof Usage, EvidenceValue>>;

export type Issue = Readonly<{
  kind: "duplicate" | "conflict" | "missing_day" | "missing_latency"
    | "invalid_cost" | "invalid_row" | "normalized_service";
  date: string | null;
  service: string | null;
  sourceRows: readonly number[];
  message: string;
  evidence?: readonly RawEvidence[];
  retainedSourceRow?: number;
}>;

export type Snapshot = Readonly<{
  meta: Selection & { rawCount: number; acceptedCount: number };
  rows: readonly Usage[];
  issues: readonly Issue[];
}>;

export type MeasurementAvailability = Readonly<{
  valid: number;
  unavailable: number;
  percent: number | null;
  complete: boolean;
}>;

export type Coverage = Readonly<{
  expectedServiceDays: number;
  observedServiceDays: number;
  missingServiceDays: number;
  percent: number | null;
  complete: boolean;
  cost: MeasurementAvailability;
  latency: MeasurementAvailability;
}>;

export type AggregateMetrics = Readonly<{
  requests: number | null;
  errors: number | null;
  errorRate: number | null;
  knownCostCents: number | null;
  coverage: Coverage;
}>;

export type DailyMetricPoint = AggregateMetrics & Readonly<{
  date: string;
  p95_ms: number | null;
}>;

export type ServiceMetrics = AggregateMetrics & Readonly<{
  service: string;
  region: string | null;
  endDateP95: number | null;
}>;
