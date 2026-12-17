# Pulse

A service operations dashboard for reviewing traffic, reliability, infrastructure spending and data quality across eight services.

[Live demo](https://pulse-ops-dashboard-nine.vercel.app) · [GitHub repository](https://github.com/arry043/safeAi) · [Production API](https://pulse-ops-dashboard-nine.vercel.app/api/usage)

## Run locally

Tested with Node.js 22.23.3 (see `.nvmrc`) and npm 10.9.9. No environment variables or accounts are required.

```sh
git clone https://github.com/arry043/safeAi.git
cd safeAi
npm ci && npm run dev
```

Open [Pulse](http://localhost:3000) or inspect the [usage API](http://localhost:3000/api/usage). Choose **Investigate search** to compare the last two weeks and inspect daily measurements.

![Pulse overview with service filters, three metrics and the Attention Queue](docs/screenshots/overview.png)

[Investigation drawer](docs/screenshots/investigation.png) · [Mobile layout](docs/screenshots/mobile.png)

## What I built

Pulse loads a fixed October 2026 snapshot through an API. Filter by service, keyword and inclusive dates to update requests, weighted error rate and known spend. The Attention Queue separates automatic deterioration alerts from data quality issues. Inspect the source evidence, switch trend metrics or use the daily table, sort services, share a filtered URL or download accepted rows as CSV.

## Main finding

**Search** went from 13,495 errors in 1,605,568 requests on October 17–23 (0.84%) to 42,156 in 1,564,182 on October 24–30 (2.70%). The increase was **1.85 percentage points** using unrounded rates. October 30 P95 reached **1,389 ms**. Errors more than tripled while traffic fell slightly. Compare the high-error days with latency and deployment logs before drawing conclusions about cause.

## Data quality decisions

The API preserves evidence for six issues. The original file stays unchanged.

| Observation | Treatment | Reason |
|---|---|---|
| Duplicate payments-api on Oct 12 | Count 92,895 requests once | All seven fields match |
| Conflicting identity on Oct 19 | Keep canonical payments-api (95,398), quarantine Payments-API (588,035) | A case-insensitive collision cannot establish a different owner |
| Missing web-gateway on Oct 19 | Leave a gap | No evidence supports reassigning the conflicting row |
| Two missing P95 values | Keep traffic and cost, return null latency | Other measurements remain usable |
| Search cost of −$130.28 | Preserve the amount in evidence, omit it from spend | Credit semantics are unknown |

## Metric definitions

- **Requests** sum accepted counts. **Error rate** is 100 × total errors / total requests, unavailable without traffic.
- **Known spend** sums usable USD amounts in integer cents. The snapshot has 44,229,319 requests, 167,518 errors (0.38%) and $16,713.25 in known spend.
- **Coverage** counts observed service-days against services × inclusive UTC days (239/240). Availability counts usable measures against that same denominator (238 costs, 237 latencies). Missing values remain distinct from zero.
- **End-date P95** uses that service’s reading on the exact final date. Daily percentiles cannot reconstruct the combined request distribution.
- **Deterioration** compares the final two seven-day calendar windows. Each requires all seven observations and positive total traffic. A rise of at least 0.50 percentage points triggers review. This is a triage policy. Web-gateway lacks October 19.

## Architecture and API

Next.js App Router reads the JSON server-side. TypeScript normalization produces a small snapshot that the browser fetches once. Local filters feed shared pure calculations for the cards, tables, evidence and a lazily loaded Recharts plot. [Architecture](docs/ARCHITECTURE.md) · [Data audit](docs/DATA_AUDIT.md)

```sh
curl -i http://localhost:3000/api/usage
```

`GET /api/usage` returns HTTP 200 JSON with `meta` (from, to, services, rawCount, acceptedCount), `rows` ordered by date and service, and `issues` with source positions and relevant evidence. Load failures return HTTP 500 with `{"error":{"code":"DATA_UNAVAILABLE","message":"Usage data is unavailable."}}`. Both responses use `Cache-Control: no-store`.

## Testing

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

`npm run check` combines the first four steps. Only browser tests require Playwright binaries (add `--with-deps` on Linux). They start the production build on port 3177. [QA evidence](docs/QA_REPORT.md) covers 153 Vitest tests and 15 browser tests per engine, including axe scans.

## Inspiration and trade-offs

Assure’s evidence-backed inspection workflow and WAWM’s shared inbox inspired the Attention Queue. Each finding opens its supporting readings. One chart with metric controls keeps the finding prominent. Local filtering works well for 239 rows. Larger datasets would need server-side aggregation and paginated evidence.

## What I would change with more time

I would confirm the source rules for billing credits and conflicting service identities, then encode those decisions in the importer.

## Coding agent usage

I directed Codex to implement the core dashboard, stretch goals and evidence workflow, with explicit criteria for ambiguous data and verification. Codex wrote substantial application and test code, checked the calculations independently against the original JSON and corrected small-change formatting and response validation during browser and code review.
