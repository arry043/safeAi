# Pulse | Technical architecture

**Target design** Next.js App Router, TypeScript, Tailwind CSS, Recharts and Vitest. This is a proposed implementation for the [product requirements](PRD.md). The earlier Node.js scratch prototype is separate. It is not a second server to maintain.

## 1. Decisions

Use one Next.js application with one GET route and a client dashboard. The snapshot is small enough to fetch once. Local filtering avoids network requests on every keystroke. Shared pure TypeScript functions allow the tests and UI to use identical arithmetic. Keep file access on the server.

Use a supported Node LTS version and record the exact tested version in the README and .nvmrc. Commit package-lock.json. The fresh-checkout command is `npm ci && npm run dev`. No environment variables, database or service accounts are required.

## 2. Proposed structure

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
| src/components/UsageChart.tsx | Metric tabs, labeled chart and accessible data alternative |
| src/components/ServiceTable.tsx | Sort controls and service drill-down |
| src/lib/normalize.ts | Canonicalization, duplicate detection, conflicts and gaps |
| src/lib/metrics.ts | Pure aggregation, daily series, coverage and trends |
| src/lib/selection.ts | Parse, validate, filter and serialize URL state |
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
- Replace query state without reloading. Restore on navigation. Serialize the current valid selection only. The drawer changes no filters.

## 6. UI and export boundaries

Use native labels, buttons and a dialog with an accessible name. Focus the dialog on open, support Escape and restore the trigger on close. Announce result counts without announcing every chart element. Chart gaps use null values with interpolation disabled. Use text alongside color.

CSV headers are date, service, region, requests, errors, p95_ms, cost_usd and flags. Use fixed column order, conventional CSV quoting, escaped quotes, blank nulls and ISO dates. Guard text cells against spreadsheet formula prefixes. Include only accepted rows and flag related issues. Build a local Blob and revoke the object URL after download.

## 7. Verification and evolution

Use synthetic inputs for edge cases and a separate fixture regression for the actual file. Validate a production build and direct API request after deployment. Keep the raw snapshot bundled with the server using a static JSON import or verified file tracing. Deploy as a server-capable Next.js app. Static HTML export alone cannot serve this design's runtime route.

If the feed grows beyond a small snapshot, move filtering and aggregation behind the same API boundary. Preserve the pure metric functions and test fixtures. First priority with more time is confirming ambiguous records and credits with the data owner.
