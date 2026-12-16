import type { Usage } from "@/lib/types";

export const day = "2024-02-29";
export const single = { services: ["alpha"], from: day, to: day };

export function usage(overrides: Partial<Usage> = {}): Usage {
  return {
    date: day, service: "alpha", region: "east", requests: 10, errors: 1,
    p95_ms: 25, cost_usd: 0.29, ...overrides,
  };
}
