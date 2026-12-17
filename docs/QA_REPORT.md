# Pulse verification · 16 December 2026

Local production candidate based on `aedafe7`. SHA-256 of the Git index listing for the tested code and configuration was `f86d75da2bb5f7a9a32a543af1c9d95cca3f49dd42466eba9c21f5702f152dcb`. Reproduce from the project root with `git ls-files -s -- src tests data package*.json *.ts .nvmrc *.mjs .github tsconfig.json | shasum -a 256`. Documentation and screenshots are outside that digest.

macOS, Node 22.23.3, npm 10.9.9, Next.js 16.5.2 (webpack), TypeScript 6.0.3. No credentials or environment files required.

## Requirement traceability

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| C1 API and startup | app/api/usage/route.ts, server/usage-loader.ts | Clean install, HTTP and usage-api tests | Pass |
| C2 metrics | metrics.ts, Overview | Independent arithmetic, metrics and regression tests | Pass |
| C3 service selection | Filters, selection.ts | Dashboard tests and browser reset | Pass |
| S1 dates | dates.ts, Filters | Calendar, draft and preset tests | Pass |
| S2 search | selection.ts | Intersection and empty browser checks | Pass |
| S3 deterioration | trends.ts | Exact boundaries and 14-day evidence | Pass |
| S4 tests | tests/*.test.ts, dashboard.test.tsx | Three time zones | Pass |
| B1 queue and evidence | AttentionQueue, EvidenceDialog | Keyboard open, inspect, dismiss | Pass |
| B2 trends, sorting and notes | UsageChart, TrendPlot, ServiceTable, DataNotes | Gap, order, all six issues | Pass |
| B3 sharing and export | params.ts, export.ts, ViewActions | Navigation, clipboard, independent CSV parse | Pass |
| B4 responsive and resilient UX | globals.css, Dashboard, Dialog | Nine widths, axe and intercepted failures | Pass |

## Independent reconciliation

A separate Python calculation parsed the original JSON with decimal money, grouped by date and lowercase service, compared full raw tuples, chose unique canonical rows on conflict and enumerated every expected service-day. Compared every accepted field and issue identity with the real API, then checked the TypeScript results for the full range, 30 daily groups, eight services and two search windows. No differences. Input SHA-256 before and after was `b819e48538d09905f4a7a8b7c9cafab2da390ae0dc642480c698ec87220412c3`.

| Metric | Expected | Independent | Application | Result |
|---|---:|---:|---:|---|
| Original records | 241 | 241 | 241 | Pass |
| Accepted / expected | 239/240 | 239/240 | 239/240 | Pass |
| Requests | 44,229,319 | 44,229,319 | 44,229,319 | Pass |
| Errors | 167,518 | 167,518 | 167,518 | Pass |
| Weighted rate | 0.38% | 0.3787487662% | 0.38% displayed | Pass |
| Known USD | 16,713.25 | 16,713.25 | 16,713.25 | Pass |
| Usable costs | 238 | 238 | 238 | Pass |
| Usable P95 | 237 | 237 | 237 | Pass |
| Quality issues | 6 | 6 | 6 | Pass |

| Service | Requests | Errors | Rate | USD | Oct 30 P95 (ms) | Days |
|---|---:|---:|---:|---:|---:|---:|
| auth-api | 4,753,407 | 9,808 | 0.21% | 1,083.92 | 86 | 30/30 |
| ledger | 1,856,519 | 3,743 | 0.20% | 1,636.14 | 170 | 30/30 |
| media-resize | 1,478,782 | 12,276 | 0.83% | 2,031.76 | 431 | 30/30 |
| notifications | 10,581,698 | 33,476 | 0.32% | 933.72 | 66 | 30/30 |
| payments-api | 2,450,938 | 10,091 | 0.41% | 2,427.94 | 186 | 30/30 |
| reports | 318,140 | 3,109 | 0.98% | 1,447.10 | 1,022 | 30/30 |
| search | 6,930,654 | 79,002 | 1.14% | 3,314.21 | 1,389 | 30/30 |
| web-gateway | 15,859,181 | 16,013 | 0.10% | 3,838.46 | 49 | 29/30 |

Search alone exceeded the 0.50-point threshold among seven eligible services. October 17–23 yielded 13,495 / 1,605,568 (0.8405125%). October 24–30 yielded 42,156 / 1,564,182 (2.6950828%). The difference is 1.8545703 points. Latest P95 is 1,389 ms versus a daily median of 259.5 ms. This warrants investigation. The data cannot establish cause.

## Acceptance matrix

| ID | Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| 01 | GET usage | 200, 241 raw, 239 accepted, 8 services, 30 dates | 200 JSON, 241 → 239, 8, Oct 1–30 | Pass |
| 02 | Full period | Reconciled headline values | 44,229,319 requests, 167,518 errors, 0.38%, $16,713.25 | Pass |
| 03 | 1/10 plus 0/990 | Weighted 0.10% | 1/1,000 = 0.10% | Pass |
| 04 | Zero traffic | Preserve counts, unavailable rate | 0 requests, 0 errors, null rate | Pass |
| 05 | Search Oct 30 | Exact daily values | 276,439 requests, 9,911 errors, 1,389 ms | Pass |
| 06 | Same day then reversed | Inclusive, preserve valid results | Oct 30 included once, invalid Apply disabled, feedback shown | Pass |
| 07 | Space-padded API | Two names | auth-api and payments-api | Pass |
| 08 | Ledger plus auth | Empty, recoverable | No match, reset restored eight | Pass |
| 09 | Oct 17–30 | Flag search, skip gateway | +1.85 points, gateway missing Oct 19 | Pass |
| 10 | Threshold | Inclusive 0.500 | 0.499 below, 0.500 flagged | Pass |
| 11 | 13 days | Explain short range | Prompt to select 14 complete days | Pass |
| 12 | Reverse input | Same observations and sums | Equal after excluding source positions | Pass |
| 13 | Payments Oct 12 | Count duplicate once | One row, 92,895 requests | Pass |
| 14 | Oct 19 identity | Canonical only, gateway missing | 95,398 retained, 588,035 quarantined, separate gap | Pass |
| 15 | Search Oct 9 | Preserve traffic and raw cost evidence | 273,809 requests, null cost, −$130.28 shown | Pass |
| 16 | Media Oct 5, auth Oct 15 | Retain traffic | Two null latencies, requests retained | Pass |
| 17 | Enter then Escape | Restore focus | Search evidence opened, trigger refocused | Pass |
| 18 | Numeric sorting and gap | Null last, broken line | Both directions, middle dot radius zero, no line across gap | Pass |
| 19 | Search Oct 24–30 | Reload selection, export seven | Identical totals on refresh, header + 7 | Pass |
| 20 | Failure at 390 and 1440 | Fit and recover | No KPIs on 500, Retry restored selection | Pass |

## Execution evidence

| Suite | Unique passes | Failed | Skipped |
|---|---:|---:|---:|
| Normalization, metrics, dates, formatting, presentation, response guard | 62 | 0 | 0 |
| Snapshot integrity and integration regression | 8 | 0 | 0 |
| API | 8 | 0 | 0 |
| Components | 16 | 0 | 0 |
| Trends | 14 | 0 | 0 |
| CSV | 10 | 0 | 0 |
| Selection and URL | 35 | 0 | 0 |
| Playwright workflows | 14 | 0 | 0 |
| Playwright accessibility | 1 | 0 | 0 |

Vitest 5.1.2 passed 153 tests each in UTC, Asia/Kolkata and America/Los_Angeles. Playwright 1.66.0 ran the same 15 cases on each engine (45 executions). No retries or skips. A first browser run exposed an ambiguous test locator for two valid links. Scoping it to the queue resolved all three failures.

| Headless engine | Viewport | Workflows | Result |
|---|---|---|---|
| Chromium 160.0.8195.19 | 1280×720 plus widths below | A–L and axe | 15/15 |
| Firefox 162.0 | 1280×720 | A–L and axe | 15/15 |
| WebKit 27.2 | 1280×720 | A–L and axe | 15/15 |

| Chromium viewport | Layout | Page overflow | Interaction | Result |
|---|---|---|---|---|
| 320×800 | Compact | None | Touch, chart, drawer, export | Pass |
| 360×800 | Compact | None | Touch, chart, drawer, export | Pass |
| 390×844 | Compact | None | Same plus retry and reload | Pass |
| 430×932 | Compact | None | Touch, chart, drawer, export | Pass |
| 768×1024 | Tablet | None | Touch, tables, share | Pass |
| 1024×768 | Desktop | None | Filters, sort, inspect | Pass |
| 1280×800 | Desktop | None | Filters, sort, inspect | Pass |
| 1440×900 | Desktop | None | Same plus retry and reload | Pass |
| 1920×1080 | Wide | None | Filters, sort, inspect | Pass |

Reviewed production screenshots. The lead finding and its comparison periods are visible alongside separate data issues at desktop width. On phones, the filters and stacked metrics precede the finding. Wide tables scroll within their regions. Viewport emulation does not establish physical device or Safari compatibility.

### Accessibility

Axe scanned overview, filters, filtered results, empty results, investigation, full notes, daily table, sharing and failure on each engine. Across 27 scans there were zero critical, serious, moderate or minor violations. Keyboard checks included skip link, visible focus, metric switching, sortable headers, native modal focus, Escape and return focus. Daily readings have a table alternative. Labels, live status, validation associations and clipboard fallback were inspected. Also exercised reduced motion and a 640px viewport equivalent to 1280px at double zoom. Native browser zoom and assistive technology remain unverified. Automated checks cannot establish full WCAG conformance.

**One-minute usability study** — UNTESTED — No independent human reviewer participated.

### API, network and exports

The production route trace includes the JSON. GET returned 200, application/json, no-store. POST, PUT, PATCH and DELETE returned 405. Failure fixtures verified the safe 500 contract. One initial usage request and zero additional requests during local interactions, including rapid edits, dialogs, downloads and history changes. A full navigation or deliberate retry fetched again. Delayed, aborted, 500, malformed and invalid JSON responses recovered. No unexpected resource failures, external requests, hydration errors or chart warnings in the observed production flows.

Python CSV parsing compared all fields, flags, precision and order on 36 downloads (four cases at nine widths). Full exports had 239 records and the totals above. Search week had seven rows, 1,564,182 requests, 42,156 errors and $782.03. Oct 9 search had blank cost and invalid_cost. Oct 19 payments had one row with 95,398 requests and conflict_quarantined. Gateway export was disabled that day. Fixtures covered quotes, Unicode, embedded newlines, formulas, zero, filenames and object URL cleanup.

### Local production performance

Lighthouse 13.8, three runs per preset, medians. Navigation responseStart was sampled separately in Chromium at 1440 and 390px. No field INP or real-user data.

| Metric | Desktop | Mobile |
|---|---:|---:|
| Performance | 100 | 98 |
| Accessibility / best practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 |
| FCP | 205 ms | 754 ms |
| LCP | 546 ms | 2,406 ms |
| CLS | 0 | 0 |
| TBT | 0 ms | 18 ms |
| TTFB (one local navigation) | 6.5 ms | 1.3 ms |
| Initial JS transfer | 289,072 B | 161,090 B |
| API transfer / decoded | 5,202 / 32,447 B | 5,202 / 32,447 B |
| Requests | 18 | 16 |

Before deferral, a single mobile run scored 89 with 286,458 B of scripts and 3,222 ms LCP. Desktop still loads the nearby plot, adding two requests and about 2.6 KB versus baseline.

### Defects and disposition

| ID | Severity | Reproduction and impact | Cause and correction | Regression |
|---|---|---|---|---|
| 01 | P2 | Open auth-api details. A small increase read +0.00 points | Fixed precision in AttentionQueue lost direction. formatting.ts describes changes under 0.01 | Formatting and browser cases passed |
| 02 | P2 | Submit a fixture spanning 2026–9999 to isSnapshot. It accepted an excessive calendar | Client omitted server limit. dates.ts shares the 100,000 service-day cap with normalize.ts and snapshot.ts | response.test.ts failed before and passed after |
| 03 | P3 | Mobile startup fetched the offscreen plot | Eager Recharts import. UsageChart defers TrendPlot near the viewport with fixed height | Lighthouse and chart workflows above |

### Release assessment

Clean installation, reviewer startup, lint, strict type checks, tests, production build and browser checks passed. Both npm audits returned zero vulnerabilities. Major upgrades for TypeScript and Node types were left outside this release. Pattern review of indexed files and reachable history found no credential matches. The raw file was absent from client bundles. Prior reference materials remain in existing Git history.

No known P0/P1 blocker for this snapshot. This is a read-only dashboard. Credit semantics and conflicting identities still need source-owner confirmation. See the [implementation record](IMPLEMENTATION.md) for publication and applicant review.

## Public release checks · 17 December 2026

The [application commit](https://github.com/arry043/safeAi/commit/e7601f43e1cb0d76c6f8196b2e0aa08192910a35) passed [GitHub Actions](https://github.com/arry043/safeAi/actions/runs/49871674746) and clean-clone verification. Vercel built the tracked tree from the repository root with npm ci and npm run build. Deployment metadata matched that commit. The subsequent release notes and links change only documentation.

Signed-out Chromium at 1440px and 390px reached the [production dashboard](https://pulse-ops-dashboard-nine.vercel.app) and [usage API](https://pulse-ops-dashboard-nine.vercel.app/api/usage) over HTTPS with HTTP 200. The API returned 239 accepted observations, eight services and six issues. Requests, errors, weighted rate and known spend matched the reconciliation table.

Service and date filters, keyword search, queue evidence, chart changes, sorting and share links worked. The [seven-day search view](https://pulse-ops-dashboard-nine.vercel.app/?service=search&from=2026-10-24&to=2026-10-30&metric=rate) and downloaded seven-row CSV matched 1,564,182 requests, 42,156 errors and $782.03. Neither viewport showed page overflow or unexpected browser errors. GitHub rendered the README and overview image without login.
