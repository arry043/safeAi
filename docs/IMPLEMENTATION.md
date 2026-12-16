# Pulse | Phased implementation and verification plan

**Goal** Help an operations lead find the service that needs attention, check the evidence and share a decision within ten minutes.

**Status** Phases 00–10 verified locally. Phase 11 is next. Checkboxes represent work to verify. The reference numbers come from the original snapshot and the cleaning policy in [PRD.md](PRD.md). Follow [ARCHITECTURE.md](ARCHITECTURE.md) for types and calculations. Record completed milestones in [CHANGELOG.md](CHANGELOG.md).

## 1. Build order and time budget

The complete plan covers C1–C3, S1–S4 and B1–B4. The assignment suggests about an hour. Use the time checkpoints to protect a working submission. The full bonus scope may take longer.

| Target elapsed time | Phases | Working result |
| --- | --- | --- |
| 0–5 min | 00–01 | Input preserved, project boots |
| 5–18 min | 02–04 | Tested normalization, metrics and API |
| 18–30 min | 05 | Runnable dashboard with service filter |
| 30–42 min | 06–07 | Date range, search and automatic regression finding |
| 42–50 min | 08–10 | Prioritize evidence, then chart and sharing as time allows |
| 50–60 min | 11–12 | Verify, document, publish and report any gaps |

**At minute 50** stop adding features and verify the latest working version. If a bonus is unfinished, keep its last usable form, remove dead controls and identify the remaining tasks. If continuing afterward, complete the outstanding phases and repeat 11–12 on the final commit.

**Working rule for every phase** Inspect existing work first. Implement the smallest change that satisfies the exit check. Run relevant tests, fix regressions and record changed files, commands, observed results and unresolved issues. Code alone does not establish completion.

## 2. Implementation phases

### Phase 00 — Audit the workspace and the data

**Purpose** Establish a reproducible starting point before changing files.

**Inputs** Assignment brief, original service-usage.json, project documents, repository instructions and any existing project.

- [x] Inspect the working directory, Git root, current branch, uncommitted files, package scripts, lockfiles and installed Node and npm versions. Preserve user edits.
- [x] Locate the supplied JSON. Record its SHA-256 digest, field names, date bounds, distinct raw labels, regions and row count. Work from a copy if moving files would disturb existing work.
- [x] Group by date and normalized service name. Compare all fields before classifying a pair as identical or conflicting. List missing service-days, null measures and negative spend.
- [x] Compare the findings to the PRD. Record discrepancies before relying on reference totals. Keep raw data and hiring materials separate.

**Exit check** The supplied file should contain 241 rows over October 1–30, 2026. Explain why nine distinct spellings represent eight expected services. Confirm the original digest is unchanged.

### Phase 01 — Scaffold the application and design foundation

**Depends on** 00. **Files** package.json, package-lock.json, .nvmrc, .gitignore, src/app/layout.tsx, src/app/page.tsx and globals.css.

- [x] Create or reuse one Next.js App Router app with TypeScript, Tailwind, ESLint and npm. In an occupied folder, scaffold elsewhere and merge only necessary files. Keep a single Git root.
- [x] Add Recharts and Vitest. Define dev, build, start, lint, typecheck and non-watch test scripts. Pin the tested Node version. Exclude dependencies, generated builds, local settings and secrets.
- [x] Place the unchanged snapshot in data/service-usage.json outside public assets. Verify its digest against Phase 00.
- [x] Define typography, spacing, borders, surface colors and visible focus styles. Use neutral cards, high-contrast text, one accent and labeled warning states. Reserve stable space for the heading, filters, three cards and first finding.
- [x] Start with a semantic page shell and loading state. Avoid sample production metrics.

**Exit check** Run `npm ci && npm run dev` at the project root. Open the root page and check for hydration errors. Confirm a clean install works without credentials.

### Phase 02 — Normalize records and preserve evidence · C1, S4

**Depends on** 01. **Files** src/lib/normalize.ts, shared types and tests/normalize.test.ts.

- [x] Define Usage, Issue and Snapshot per the architecture. Give each input row a one-based source position. Return new objects without mutating the input.
- [x] Write small fixtures for invalid dates, negative counts, errors above requests, exact duplicates, case conflicts, missing measurements and unknown services.
- [x] Validate identity and counts. Quarantine unusable records. Deduplicate using the seven original fields in a fixed order before applying any numeric repair.
- [x] Group by canonical service and date. Normalize lone case variants. If conflicting entries exist, keep a unique exact canonical spelling and retain the rejected evidence. Quarantine unresolved ties. Never infer another service from traffic volume.
- [x] Keep valid measurements when only p95 or cost is unusable. Set the affected field to null and record its raw value and reason. Preserve legitimate zeros.
- [x] Build a UTC calendar across the source window and compare each service with every expected date. Add missing-day issues independently of quarantined rows. Sort accepted rows deterministically.

**Exit check** Verify 239 accepted service-days out of 240 expected, 238 usable cost readings and 237 usable latency readings. Expect six issues when the October 19 conflict and missing gateway day are recorded separately. Reverse the input and compare accepted values excluding source positions.

### Phase 03 — Implement the metric engine · C2, S4

**Depends on** 02. **Files** src/lib/metrics.ts and tests/metrics.test.ts.

- [x] Implement a single aggregate function for cards, service groups, daily buckets and comparison windows. Return requests, errors, weighted rate, known cost and valid measurement counts.
- [x] Calculate error rate as 100 × total errors / total requests. Return null for zero traffic. Add accepted cost in integer cents. Distinguish a known zero from no accepted cost.
- [x] Compute coverage from selected services × inclusive calendar days. A missing day reduces coverage even if it is the first or last selected date.
- [x] Generate a point per calendar day. Use null for an entirely missing measurement and mark incomplete totals as partial. End-date p95 comes only from the requested service on that exact date.
- [x] Test synthetic fixtures independently from the real dataset. Keep arithmetic at full precision and format values only at display time.

**Exit check** Reproduce 44,229,319 requests, 167,518 errors, 0.38% displayed error rate and $16,713.25 known spend. Check that 1 error across 1,000 requests displays 0.10% even when service traffic is uneven.

### Phase 04 — Expose and verify the API · C1

**Depends on** 02–03. **Files** src/app/api/usage/route.ts and tests/usage-api.test.ts.

- [x] Load the local snapshot server-side through a bundled import or verified file tracing. Reuse the normalizer. Keep the request handler small.
- [x] Return HTTP 200 JSON with meta, rows and issues. Include bounds, canonical services, rawCount and acceptedCount. Restrict evidence to expected dataset fields.
- [x] Handle loader and structural failures with HTTP 500 and the DATA_UNAVAILABLE response defined in the architecture. Exclude stack traces and paths.
- [x] Exercise both responses with a test loader or mock. Keep the original JSON intact. Check the actual endpoint with curl.

**Exit check** A direct GET returns eight services and 239 rows. The October 9 search row has null cost and its issue retains −$130.28. A simulated failure returns the documented safe error.

### Phase 05 — Deliver the first working dashboard · C1–C3

**Depends on** 04. **Files** Dashboard.tsx, Filters.tsx, Overview.tsx, ServiceTable.tsx under src/components and src/lib/selection.ts.

- [x] Fetch the snapshot on initial load. Show a loading indicator, an error message and a working Retry action. Reuse loaded data for local filtering.
- [x] Display the latest observation date, All services, eight canonical choices and Reset. Use one selected dataset for every visible result.
- [x] Render Total requests with coverage, Error rate with error count, and Known spend with excluded or missing cost count. Add a brief explanation of weighting and partial totals.
- [x] Build a semantic table with service, region, requests, errors, rate, end-date p95, known spend and days observed. Default to descending error count. Show an em dash for unavailable values.
- [x] Keep a simple data notes section accessible even before the evidence drawer exists. Verify the full flow and save a runnable checkpoint.

**Exit check** Select search, verify that only its totals and row remain, then reset to eight rows and Phase 03 totals. Confirm switching services makes no new API request. The assignment core is demonstrable here.

### Phase 06 — Add date range and service search · S1, S2, S4

**Depends on** 05. **Files** Filters.tsx, src/lib/selection.ts and tests/selection.test.ts.

- [x] Add labeled From and Through date inputs plus Last 7 days, Last 14 days and Full period. Anchor presets to the snapshot end. Include both endpoints.
- [x] Keep draft dates separate from the last valid selection. Explain reversed, incomplete or out-of-bounds dates inline. Clearly label the results still displayed.
- [x] Trim search text, match names case-insensitively and intersect with the dropdown. Keep all dropdown options available. Provide clear-search and reset-all actions.
- [x] Filter issues by service and date independently of accepted rows. Distinguish no matching names from a known service with missing readings. Preserve relevant quality notes.
- [x] Test inclusive dates, conflicting filters, missing days and reset. Reuse these helpers for future chart, queue and export work.

**Exit check** “ API ” matches only auth-api and payments-api. Ledger plus “auth” returns no match. Web-gateway on Oct 19 shows a missing reading. Search on Oct 30 shows 276,439 requests and 9,911 errors.

### Phase 07 — Detect deterioration and explain the result · S3, S4

**Depends on** 03 and 06. **Files** src/lib/metrics.ts, AttentionQueue.tsx and tests/trends.test.ts.

- [x] For each selected service, take the final 14 selected calendar days. Split them into consecutive seven-day windows. Require every date once per service and positive request totals in both weeks.
- [x] Compute the recent weighted rate minus the previous weighted rate in percentage points. Apply a named inclusive 0.50-point demo threshold before rounding. Sort descending by change, then service name.
- [x] Return explicit reasons for unavailable comparisons. Distinguish insufficient evidence from a completed comparison below threshold.
- [x] Show the top finding above the chart with both date ranges, rates, error volume and an investigation suggestion. Use an inline explanation until Phase 08. Avoid claiming a root cause.
- [x] Test the 0.499 and 0.500 boundaries, 13 days, a missing internal day, zero traffic and a declining rate.

**Exit check** Oct 17–30 flags search at 0.84% → 2.70%, up 1.85 percentage points using unrounded rates. The latest week has 42,156 errors across 1,564,182 requests. Web-gateway is ineligible. All stretch features are demonstrable here.

### Phase 08 — Build the Attention Queue and evidence drawer · B1

**Depends on** 07. **Files** AttentionQueue.tsx, EvidenceDialog.tsx and the data notes view.

- [x] Separate service regressions from data-quality issues. Rank performance findings first. Group repeated quality issues and expose their individual dates and source rows.
- [x] Open a native dialog from a finding or service row. Show the selected service, region, affected dates, coverage, weekly numbers, daily rate and latency evidence, and a suggested next check.
- [x] For quality issues show the original value, what was retained or excluded and how it changed the result. Include a full-snapshot report clearly distinguished from filtered findings.
- [x] Preserve filters, label the dialog, move focus inside, support Escape and Close, and restore focus to the trigger. Keep it usable at phone width.

**Exit check** Open Investigate search using the keyboard. Find the Oct 30 p95 of 1,389 ms and close without losing context. Inspect the October 19 conflict and missing gateway reading separately. This is the Assure and WAWM-inspired workflow.

### Phase 09 — Add interactive trends and sortable breakdown · B2

**Depends on** 06 and 08. **Files** UsageChart.tsx, ServiceTable.tsx and daily series tests.

- [x] Use one responsive Recharts chart with error rate, requests, known spend and daily p95 tabs. Enable p95 only for a single service and explain the restriction. Fall back to error rate when selection expands.
- [x] Label dates, axes and units. Show exact values on hover or focus. Keep gaps visible, mark partially observed days and handle a single day with a visible point.
- [x] Provide a daily data table with the same values for keyboard and screen-reader users. Link each service row to the existing evidence dialog.
- [x] Add header buttons with accessible sort state. Sort numbers numerically, keep nulls last in both directions and use deterministic tie-breaking.

**Exit check** View media-resize around Oct 5. The latency line breaks while requests remain available. Compare chart values with the daily table. Check ascending and descending sorts, then return to All services.

### Phase 10 — Make filtered results shareable · B3

**Depends on** 06 and 09. **Files** src/lib/selection.ts, src/lib/export.ts, Dashboard.tsx and tests/export.test.ts.

- [x] Parse and serialize service, from, to, q and metric. Validate bounds, allowed metrics and service names. Restore valid state on reload and browser navigation. Explain invalid inputs and use safe defaults.
- [x] Synchronize only valid filter changes without a reload. Copy the current URL on demand. Offer a selectable link if clipboard access fails.
- [x] Export filtered accepted rows in stable date and service order using date, service, region, requests, errors, p95_ms, cost_usd and flags. Leave nulls blank. Exclude quarantined records and point users to Data notes.
- [x] Quote CSV fields correctly, escape embedded quotes and guard text cells against spreadsheet formula prefixes. Revoke temporary object URLs after download. Disable export when empty.
- [x] Test URL round trips, malformed dates, incompatible p95 views, commas, quotes, line breaks, empty cells and formula-like text.

**Exit check** Copy the search-only Oct 24–30 link into a new tab. Confirm identical totals and metric. Inspect the downloaded CSV for seven data rows plus a header. Confirm Oct 9 cost exports blank with an explanatory flag.

### Phase 11 — Verify usability and production behavior · B4 and regression

**Depends on** the latest runnable checkpoint. **Files** affected UI components, tests and CHANGELOG.md.

- [ ] Run the acceptance matrix below. Record pass, fail or untested against each relevant scenario. Run the clean-install and production checks in section 4.
- [ ] At 1440 px, keep the headline metrics and first finding visible near the top. At 390 px, stack cards, use a full-width detail view and restrict horizontal scrolling to table containers.
- [ ] Check readable contrast, text status labels, visible focus, logical tab order, control names, dialog dismissal and keyboard access to daily values.
- [ ] Simulate slow loading, a failed request, successful retry, no matches, missing data and disabled clipboard access. Inspect browser console and network activity.
- [ ] Ask a reviewer to identify the worsening service and supporting evidence within one minute if possible. Report this as untested if no reviewer participates.

**Exit check** Document the exact commands, test counts, production API response, manual device checks and outstanding defects. Repeat failed checks after fixing them. Do not infer browser behavior from unit tests.

### Phase 12 — Document, publish and prepare submission

**Depends on** 11. **Files** README.md, CHANGELOG.md and release notes.

- [ ] Write the README in reviewer order. Start with the one-command launch and tested Node version, then include the main finding, API, calculation rules, data caveats, test commands and one future improvement.
- [ ] Explain how Assure inspired the review evidence and WAWM inspired the queue. Identify implemented features separately from planned work.
- [ ] Review the publication checklist in section 5. Record the tested commit and actual public URLs. Verify the same selection locally and on the deployed origin.
- [ ] Tailor the submission drafts to completed work and the actual Codex contribution. The applicant must personally review the ownership declaration.

**Exit check** A signed-out reviewer can open at least one public link. Prefer a public repository and a matching working live page. If publication is blocked, record the blocker and leave this phase open.

## 3. Acceptance checks

Use independent expected values. Avoid computing expected results by calling the function under test.

| Check | Input or action | Expected result |
| --- | --- | --- |
| C1 | GET /api/usage | 200 JSON, 241 raw, 239 accepted, eight services and 30 dates |
| C2 | Full range | 44,229,319 requests, 167,518 errors, 0.38% rate, $16,713.25 known spend |
| C2 | 1 error in 10 requests plus 0 in 990 | 0.10% weighted rate |
| C2 | Zero requests and zero errors | Rate unavailable, counts remain zero |
| C3 | Select search on Oct 30 | 276,439 requests, 9,911 errors, p95 1,389 ms |
| S1 | Select Oct 30 to Oct 30, then reverse a longer range | One day included, invalid range clearly explained |
| S2 | Search for “ API ” with all services | Only auth-api and payments-api remain |
| S2 | Select ledger and search for “auth” | No match, reset restores full results |
| S3 | Select Oct 17–30 | Search flagged at +1.85 points, web-gateway comparison unavailable |
| S3 | Synthetic deltas of 0.499 and 0.500 points | Only the second triggers the inclusive threshold |
| S3 | Select 13 days | No weekly comparison, clear reason |
| S4 | Reverse input order and repeat normalization | Same accepted values and totals, source positions may differ |
| S4 | Payments on Oct 12 | Count 92,895 requests once |
| S4 | Oct 19 | Keep payments-api at 95,398 requests, quarantine 588,035, show gateway gap |
| S4 | Search on Oct 9 | Keep 273,809 requests, show unavailable spend and original negative amount in notes |
| S4 | Media-resize on Oct 5 or auth-api on Oct 15 | Latency absent, traffic retained |
| B1 | Open a finding by keyboard, then Escape | Evidence appears and focus returns to the trigger |
| B2 | Sort error counts and inspect latency gap | Numeric order, missing values last and chart line interrupted |
| B3 | Copy a search-only Oct 24–30 link and reload | Same totals and filters, CSV contains seven data rows plus header |
| B4 | Test 390 px and 1440 px widths, simulate failed fetch | Page fits, retry restores data, controls remain usable |

## 4. Verification commands

Run from a clean checkout after implementing the scripts. These commands are acceptance steps, not a report of passed tests.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run start
```

With the production server running, use a second terminal.

```sh
curl -fsS http://localhost:3000/api/usage | node -e '
let body = ""
process.stdin.on("data", chunk => body += chunk)
process.stdin.on("end", () => {
  const {meta, rows} = JSON.parse(body)
  console.log(meta)
  if (rows.length !== 239 || meta.services.length !== 8) process.exitCode = 1
})'
```

Stop the production server before testing the README startup command on the same port. Open the page, inspect the actual network response and check the console. Repeat the key checks on the deployed origin.

## 5. Publication and submission

- [ ] Write a concise README with the one-command setup, tested Node version, screenshot if available, API path, formulas, issue policy, tests, limitations and one improvement.
- [ ] Inspect staged files and Git history for credentials, local machine paths, employer code and private material. Include only the permitted dataset and project files.
- [ ] Publish a public Git repository. Deploy the same commit to a Next.js-compatible host if possible. Open both links signed out and verify the deployed API, initial cards and service filter.
- [ ] Record the actual commit, test results, links and any unfinished features. The form requires at least one public link. Both are preferred.
- [ ] Review every function and explain the data decisions personally before checking the ownership declaration. Never submit chat history.

### Submission drafts

Use these only after checking the final implementation. Remove claims about anything unfinished and state where work stopped.

**What did you build?**  
I built Pulse, a dashboard that helps an operations lead identify which service to investigate first. It shows traffic, reliability and known spend, with a review queue that links each warning to the underlying readings.

**How did you use the coding agent?**  
I used Codex to inspect the dataset, plan the dashboard and define test cases. I asked for all the stretch goals, and the plan evolved from four separate charts to one chart with metric tabs to leave room for the investigation queue.

**What would you change with more time?**  
I would confirm how the source system represents billing credits and conflicting service labels, then turn those decisions into tested import rules.

**Optional inspiration note**  
Assure gives reviewers evidence for uncertain inspections, while WAWM brings pending work into one inbox. Pulse applies that pattern by placing the most important service regression alongside the readings that explain it.
