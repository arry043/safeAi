# Pulse | Technical architecture

**Implementation** Next.js App Router, TypeScript, Tailwind CSS, Recharts and Vitest. See the [product requirements](PRD.md).

## 1. Decisions

Use one Next.js application with one GET route and a client dashboard. The snapshot is small enough to fetch once. Local filtering avoids network requests on every keystroke. Shared pure TypeScript functions allow the tests and UI to use identical arithmetic. Keep file access on the server.

Use a supported Node LTS version and record the exact tested version in the README and .nvmrc. Commit package-lock.json. The fresh-checkout command is `npm ci && npm run dev`. No environment variables, database or service accounts are required.

## 2. Runtime design

The Node route calls `src/lib/server/usage-loader.ts`, guarded by `server-only`. It reads a fixed path relative to the application root. The Webpack production route trace includes data/service-usage.json. Ship that file with the server. GET normalizes parsed JSON and serializes the snapshot directly with Response.json. Reading, parsing, normalization and serialization failures return the same safe 500. Both responses use Cache-Control no-store. The next request rereads the file.

The page and layout remain server components. Dashboard owns the network request, native selector and Reset. An abort signal prevents stale updates. A microtask allows Strict Mode cleanup before fetching. The snapshot guard checks metadata, ordered unique readings and issue structure before storing the result. Client and server reject calendars larger than 100,000 service-days before expanding daily values. A failed request offers Retry. Rendering errors use the route error boundary.

`selectUsage` validates the applied window against metadata, scopes issues independently and calls the shared aggregate functions. Cards, table and notes consume that one result. Unknown selections raise a RangeError. Service changes do not invalidate the snapshot.

### Structure

| Path | Responsibility |
| --- | --- |
| data/service-usage.json | Unmodified input, outside public assets |
| src/app/api/usage/route.ts | Read the snapshot, normalize, respond with JSON or a safe error |
| src/app/page.tsx | Page shell, title and loading boundary |
| src/components/Dashboard.tsx | Fetch once, validate URL state and coordinate selection |
| src/components/Filters.tsx | Service, keyword, date range, presets and reset |
| src/components/Overview.tsx | Cards, coverage and comparison labels |
| src/components/AttentionQueue.tsx | Ranked findings and unavailable comparisons |
| src/components/EvidenceDialog.tsx | Native dialog with daily evidence and issue explanations |
| src/components/UsageChart.tsx | Metric tabs and daily table. IntersectionObserver loads TrendPlot.tsx within 200px of the viewport, reserving 272px for the plot |
| src/components/ServiceTable.tsx | Sort controls and service drill-down |
| src/lib/normalize.ts | Canonicalization, duplicate detection, conflicts and gaps |
| src/lib/metrics.ts | Pure aggregation, daily series and coverage |
| src/lib/selection.ts | Validate date drafts and intersect service filters |
| src/lib/trends.ts | Calendar eligibility and exact threshold comparison |
| src/lib/presentation.ts | Chart metrics, partial points and raw-value sorting |
| src/lib/params.ts | Parse and serialize applied URL state |
| src/components/ViewActions.tsx | Clipboard, fallback and download dialogs |
| src/components/DailyDataTable.tsx | Shared chart and investigation evidence |
| src/lib/export.ts | CSV serialization from the same filtered rows |
| tests/*.test.ts | Small fixtures, snapshot regression and API contract tests |

These are responsibility boundaries. Combine small components when that makes the implementation easier to follow.

## 3. API contract

`GET /api/usage` returns HTTP 200 and application/json. There are no required query parameters. The API serves the full cleaned snapshot and issue metadata. The browser handles the dashboard query string.

```ts
type Usage = {
  date: string          // YYYY-MM-DD
  service: string       // canonical identifier
  region: string
  requests: number
  errors: number
  p95_ms: number | null
  cost_usd: number | null
}

type RawEvidence = Partial<Record<keyof Usage,
  string | number | boolean | null | { invalid: string }>>

type Issue = {
  kind: 'duplicate' | 'conflict' | 'missing_day' | 'missing_latency'
      | 'invalid_cost' | 'invalid_row' | 'normalized_service'
  date: string | null
  service: string | null
  sourceRows: number[]  // one-based positions, empty for missing days
  message: string
  evidence?: RawEvidence[]
  retainedSourceRow?: number
}

type Snapshot = {
  meta: {
    from: string
    to: string
    services: string[]
    rawCount: number
    acceptedCount: number
  }
  rows: Usage[]
  issues: Issue[]
}
```

For example, the accepted search row on October 9 is:

```json
{"date":"2026-10-09","service":"search","region":"ap-southeast-1","requests":273809,"errors":1695,"p95_ms":248,"cost_usd":null}
```

Keep the original negative amount in the corresponding issue. Expose only known dataset fields. Never return stack traces, machine paths or unrelated files. Missing, unreadable or structurally unusable input returns HTTP 500 with `{"error":{"code":"DATA_UNAVAILABLE","message":"Usage data is unavailable."}}`. An empty filtered result is a normal UI state.

## 4. Processing order and invariants

1. Validate the array and known fields. Require real ISO calendar dates, nonempty service and region, safe nonnegative integer counts and errors no greater than requests. Quarantine unusable rows with source positions. Validate optional measures independently. Preserve recorded zero values.
2. Establish the eight canonical services for this fixture from the repeated source labels. The expected list is auth-api, ledger, media-resize, notifications, payments-api, reports, search and web-gateway. Compare trimmed lowercase names while preserving source spelling. Flag unexpected identities.
3. Compare all seven source fields in a fixed order before discarding invalid measures. Drop exact copies once. Group remaining observations by canonical service and date. The fixture has one region per service. Treat conflicting region records as ambiguous until that contract changes.
4. For competing rows keep a unique exact canonical spelling when other candidates are case variants. Keep the rejected evidence. If equally plausible candidates differ, quarantine the group. Never depend on input order. A lone case variant can be normalized.
5. Set negative or invalid cost and missing or invalid latency to null with field-level issues. Convert accepted dollar values to integer cents before adding them.
6. Build the inclusive UTC calendar between snapshot boundaries. Cross it with the expected services and flag absent keys. No synthetic traffic rows. Keep a conflict and a missing day as distinct issues.
7. Sort output by date then service. Return metadata and issues from this same pass. The expected count is 241 − 1 duplicate − 1 conflict = 239 accepted observations. A field issue does not reduce the row count.

### Implemented boundaries

[Shared types](../src/lib/types.ts) use readonly inputs. `normalizeUsage(input, { services, range })` defaults to the central service catalog and the bounds of all valid source dates, including dates on rejected rows. Explicit bounds must contain those dates. Bad options raise RangeError. Dates use inclusive UTC arithmetic.

Non-arrays, empty arrays and inputs without any candidate passing mandatory validation raise DataUnavailableError with code DATA_UNAVAILABLE. A conflict-only dataset still returns its evidence and gaps. To bound malformed input expansion, the normalizer rejects more than 100,000 expected service-days or known values nested beyond depth 32 with the same error. These are local safeguards for this small snapshot.

Issues sort by date, service, kind, message, evidence and first position, with unknown scope first. Conflict evidence follows source positions and identifies the retained position when resolved. Exact copies share one example. A corrected lone label produces normalized_service. Evidence omits absent keys, preserves scalar values and tags non-finite or non-scalar inputs without exposing nested payloads.

[Metrics](../src/lib/metrics.ts) accept normalized rows and an explicit selection of services, from and to. Each entry point scopes its input, counts distinct selected identities and rejects duplicate selected service-days. Invalid ranges and unsafe integer sums raise RangeError. Empty selections yield null totals and percentages, no service groups and one unavailable point per selected date. Observation, cost and latency coverage each use the full expected denominator. A service with no readings or varying regions has a null region.

[Money conversion](../src/lib/money.ts) reads the parsed number's decimal representation. Negative, non-finite, fractional-cent or unsafe amounts become null at normalization. Exact cents are summed before conversion to USD for display. Precision already lost during JSON number parsing cannot be recovered. A feed requiring finer precision should supply decimal strings or integer cents.

## 5. Derived state

The dashboard retains the snapshot, valid filter state, sort order and open detail identifier. Derive everything else from those inputs. Never maintain separate mutable totals for a card and a table.

- Parse a URL such as `/?service=search&from=2026-10-17&to=2026-10-30&metric=rate`. Supported keys are service, from, to, q and metric. Validate against observed bounds and allowed values. Use safe defaults and a short explanation for invalid links.
- Generate selected dates from calendar bounds before filtering observations. This preserves a missing first or last day. Filter services by both name conditions. Select issues independently of accepted rows so gaps still appear. Show unscoped issues in the global quality report.
- Use a single aggregate function for totals, per-service rows and daily buckets. Coverage denominator is selected dates multiplied by selected services. Track valid cost count separately. Return null if there are no usable values. Rate is 100 times summed errors divided by summed requests, null for zero requests.
- End-date p95 uses only the exact selected end date for that service. Never average daily percentiles. Multi-service charts fall back to error rate when p95 becomes unavailable.
- For a selected end date D, compare D−13 through D−7 with D−6 through D. All 14 days must be inside the selection, present once per service and each week must have positive total requests. Compute recent rate minus prior rate in percentage points. Apply the 0.50 cutoff before rounding. Sort descending with service name as tie-breaker.
- Round only for display. The observed search delta is 2.6950828 − 0.8405125 = 1.8545703 points. Subtracting rounded labels would give 1.86 instead of 1.85.
- The dashboard mounts filter state after successful snapshot validation. Draft dates stay separate. Presets clamp to the available period. Invalid drafts never affect the URL, analytics or export.
- The first occurrence of each query key wins. Invalid dates fall back as a pair, unknown services fall back to the full catalog, and invalid or incompatible metrics fall back to rate. URLSearchParams encodes trimmed search text. Omit defaults and discard unrelated keys. Next.js integrates native history updates. Search replaces the current entry, intentional changes push new entries, and popstate restores state without fetching.
- A performance or service investigation stores its kind and service identifier. A quality investigation references an immutable issue. The dialog derives daily evidence from the current view or full snapshot and closes on applied filter changes.
- The trend engine cross-multiplies the integer counts with BigInt for exact threshold and ranking comparisons. Only ordinary numeric results reach the UI. Missing latency or cost does not invalidate a traffic comparison.

## 6. UI and export boundaries

Use native labels, buttons and a dialog with an accessible name. Focus the dialog on open, support Escape and restore the trigger on close. Announce result counts without announcing every chart element. Chart gaps use null values with interpolation disabled. Use text alongside color.

Recharts and the daily table consume buildDailySeries. The line is linear with gaps for nulls. Valid cost counts qualify partial daily spend. Sorting reads raw values with nulls last in both directions and canonical service names breaking ties. Display order never changes exported order.

CSV headers are date, service, region, requests, errors, p95_ms, cost_usd and flags. Use fixed column order, conventional CSV quoting, escaped quotes, blank nulls and ISO dates. Guard text cells against spreadsheet formula prefixes. Include only accepted rows and flag related issues. Build a local Blob and revoke the object URL after download.

Export maps duplicates to duplicate_removed and resolved conflicts to conflict_quarantined. Field and name flags use invalid_cost, missing_latency and normalized_service. Distinct flags sort alphabetically and join with a pipe. Accepted rows are sorted by ISO date and service. Empty cells preserve nulls. CRLF separates records. Double quotes are doubled inside quoted fields. Text starting with =, +, - or @ after optional whitespace, controls or formatting characters receives a leading apostrophe. Numeric cells retain their original meaning.

## 7. Verification and evolution

Use synthetic inputs for edge cases and a separate fixture regression for the actual file. Validate a production build and direct API request after deployment. Keep the raw snapshot bundled with the server using a static JSON import or verified file tracing. Deploy as a server-capable Next.js app. Static HTML export alone cannot serve this design's runtime route.

If the feed grows beyond a small snapshot, move filtering and aggregation behind the same API boundary. Preserve the pure metric functions and test fixtures. First priority with more time is confirming ambiguous records and credits with the data owner.

## Release checks

Playwright starts the production build on a dedicated loopback port. Browser workflows and axe checks live under tests/e2e. Vitest only discovers .test.ts and .test.tsx files. CI runs lint, type checks, Vitest, build and Chromium. See the [QA report](QA_REPORT.md).
