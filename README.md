# Pulse

Know what needs your attention. Pulse is a dashboard for operations teams reviewing a historical snapshot of service usage.

## Run locally

Use Node.js 22.23.3 and npm 10.9.9 (tested). With nvm, run `nvm use` first. No credentials or environment variables are required.

```sh
npm ci && npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Dashboard

Pulse covers the assignment core and optional features through Phase 10. Start with **Needs attention** below the three metrics. Open **Investigate search** to inspect the two weekly periods and daily evidence. Select any service name in the sortable breakdown for its own history. Close the drawer with Escape or Close.

Assure’s evidence-backed inspections and WAWM’s shared inbox inspired the Attention Queue. Each finding keeps the readings and data limitations close to the decision.

### Filter and investigate

- The selector intersects a trimmed, case-insensitive service search. Try `API` to show auth-api and payments-api.
- From and Through include both endpoints. Apply commits valid edits. Cancel restores the displayed dates. Last 7 days and Last 14 days end on the final snapshot date. Full period keeps name filters. Reset clears all filters and restores the error-rate chart.
- The chart and daily table use the same calendar. Switch among weighted error rate, requests, known spend and daily P95. P95 requires one effective service. Unknown days leave gaps. Amber points identify partial totals.
- Expand Data notes to inspect original values, rejected readings and handling decisions. View all data notes retains your filters while showing the entire snapshot.

### Share and export

Share copies the current view, with manual selection if clipboard access fails. The link works for people who can reach the same server. Example [search spend for the final week](http://localhost:3000/?service=search&from=2026-10-24&to=2026-10-30&metric=cost).

The URL accepts `service`, paired ISO dates `from` and `to`, search text `q` and `metric` (rate, requests, cost or p95). Defaults are omitted. The first occurrence wins for repeated keys. Invalid values produce an explanation and safe defaults. Keep sensitive text out of searches because queries appear in browser history and shared links.

Export CSV downloads accepted service-days ordered by date and service. The eight columns are `date,service,region,requests,errors,p95_ms,cost_usd,flags`. USD has two decimal places. Unknown measurements are blank. Flags use a pipe separator. No records are generated for missing days. Text resembling spreadsheet formulas is prefixed with an apostrophe.

## Usage API

```sh
curl -i http://localhost:3000/api/usage
```

The read-only endpoint returns one JSON object. `meta` contains inclusive UTC bounds, canonical services and raw and accepted counts. `rows` contains accepted service-days. `issues` explains exclusions and gaps with one-based source positions and relevant evidence. See the [contract](docs/ARCHITECTURE.md) and [source audit](docs/DATA_AUDIT.md).

The Node server reads the local file per request. Failed loads return HTTP 500 with code `DATA_UNAVAILABLE`. Retry makes a fresh request. The dashboard retains a successful response until reload. Filtering never sends another request.

## Reading the results

The illustrative review rule compares the final 14 selected calendar days in two seven-day windows. Each day needs one accepted observation and each week needs positive traffic. Recent weighted error rate minus previous weighted error rate gives the change in percentage points. An increase of at least **0.50 points** before rounding earns a review. This is a demonstration threshold.

For October 17–30, search rises from 0.84% to 2.70% (+1.85 points using full precision). Web-gateway lacks October 19, so its comparison is unavailable. The readings cannot identify a cause.

- Of 241 raw observations, one duplicate copy and one conflicting label are excluded. The canonical payments entry remains. A missing gateway day leaves 239 of 240 service-days observed.
- The weighted error rate is 100 × total errors / total requests. Here 167,518 errors across 44,229,319 requests give 0.38%. Zero requests leave the rate unavailable.
- Known spend sums valid integer cents and excludes a possible credit. The total is $16,713.25 across 238 usable costs. Fractional cents are flagged for review.
- Missing measurements remain null. Recorded zeros count. Coverage uses all expected service-days. Daily p95 is available only for one service, and the end-date value requires a reading on that exact day.

## Project guide

- `src/app/` contains the Next.js App Router shell, loading state, icon and global Tailwind CSS styles.
- `src/components/` holds React layout and card components. See the [design system](docs/DESIGN_SYSTEM.md) for Geist and Lucide usage. Recharts renders the daily series.
- `data/service-usage.json` is the unchanged snapshot, outside public assets.
- `tests/` contains Vitest checks for snapshot integrity, UTC dates, normalization, metrics real-data regressions, the API, selection, trends, formatting, sorting, URL restoration, CSV export and dashboard interactions. Run `npm test` for the full suite.

| npm command | Purpose |
| --- | --- |
| npm run dev | Start Next.js development with Webpack |
| npm run build | Build for production with Webpack |
| npm run start | Serve the production build |
| npm run lint | Run ESLint |
| npm run typecheck | Check strict TypeScript without emitting files |
| npm test | Run Vitest once |
| npm run test:watch | Watch tests during development |
| npm run check | Run lint, type checking, tests and build in order |

For production review, run `npm run build && npm run start`. To repeat the calendar checks, run `TZ=UTC npm test`, `TZ=Asia/Kolkata npm test` and `TZ=America/Los_Angeles npm test`.

## Limitations

This historical snapshot assumes one region per service. Confirm the negative search charge and the disputed payments label with the data owner. A useful next improvement is a source-provided service identifier and explicit credit field so these decisions can be tested against an authoritative contract. Comprehensive QA and publication remain in the [plan](docs/IMPLEMENTATION.md).
