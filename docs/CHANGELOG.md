# Pulse | Changelog

This log records completed work. Planned features and unchecked tasks live in [IMPLEMENTATION.md](IMPLEMENTATION.md). See the [verification report](QA_REPORT.md) for measured results.

## 2026-12-17 · v1.0.0 · Publication

- Published the [dashboard](https://pulse-ops-dashboard-nine.vercel.app) and [usage API](https://pulse-ops-dashboard-nine.vercel.app/api/usage) on Vercel Hobby.
- Verified public access, the snapshot totals, search investigation, filters, trends, sorting, sharing and CSV downloads at desktop and phone widths. Added the verified links to the README.

## 2026-12-16 · v1.0.0 release candidate · Phases 11–12

- Prepared the read-only operations dashboard for review. Filter traffic, weighted errors and known spend, inspect weekly regressions and data issues, share a view or export accepted rows.
- Verified duplicate removal, identity quarantine, missing readings and excluded costs against the unchanged dataset. The canonical spelling policy and credit handling remain assumptions to validate with source owners.
- Corrected tiny weekly changes displayed as zero and bounded response calendars. Deferred the chart library to reduce mobile startup transfer.
- Added browser regression tests, axe scanning, Chromium CI, production screenshots and reviewer documentation. Verified a clean install, 153 Vitest cases, 45 cross-engine executions and 36 reconciled downloads. Physical devices and independent human usability remain untested.

## 2026-12-16 · Phases 06–10 · Investigation and sharing

- Added inclusive UTC date inputs with draft validation and clamped presets. Service search intersects the selector. Missing observations and unmatched names have distinct recovery actions.
- Compared the final two seven-day windows for each service. Require positive traffic and one reading per day. Exact comparison at 0.50 percentage points flags search (+1.85 points). Web-gateway lacks October 19.
- Added the Attention Queue, grouped quality findings, native evidence drawers and full-dataset report. Service and daily evidence preserve the dashboard filters.
- Built one responsive Recharts visualization with four metrics, a daily table, visible gaps and partial values. Added keyboard sortable service columns, stable ties and nulls last.
- Added validated history state, clipboard sharing with manual fallback and spreadsheet-safe CSV downloads. The exported week for search has seven rows, 1,564,182 requests, 42,156 errors and $782.03 in accepted costs.
- Verified clean startup, ESLint, strict TypeScript, production build, npm run check and both HTTP servers. All 151 tests passed in UTC, Asia/Kolkata and America/Los_Angeles. npm audit found zero vulnerabilities. No project dependency changes during these five phases.
- Ran temporary Chromium journeys in development and production at 320, 360, 390, 768, 1024, 1280, 1440 and 1920px. Verified keyboard, touch, URL restoration, Retry and one fetch per normal load. Parsed 32 downloaded CSVs per environment independently against the snapshot.
- Enlarged the data notes scope control after an axe target-size finding. Repeat scans on the overview, investigation, sharing and daily data with expanded notes at 320px and 1440px found no violations under the selected rules. These checks do not establish full accessibility compliance.
- The negative charge, disputed service identity and single-region assumption remain open. Physical devices, assistive technology, broader browser coverage and release work remain pending. The original dataset checksum is unchanged.

## 2026-12-16 · Phases 04 and 05 · API and operations dashboard

- Added GET /api/usage with a traced server-only file read, normalization, uncached JSON and safe DATA_UNAVAILABLE failures. Contract tests cover evidence, exclusions, invalid input, serialization and recovery.
- Replaced the preview with a validated snapshot, local service selection and Reset, three KPI cards, an error-ranked table and expandable quality notes. Loading, empty and retry states keep missing data distinct from zero.
- Added testing-library and jsdom for component tests. All 90 tests passed in UTC, Asia/Kolkata and America/Los_Angeles. Verified clean startup, lint, type checking, production build, npm run check and zero audit findings.
- Development and production returned identical data. Unsupported mutations returned 405. Independent decimal calculations matched the API-derived metrics and all eight displayed service rows. The dataset digest is unchanged.
- Verified Chromium at widths 320, 360, 390, 768, 1024, 1280, 1440 and 1920. Fixed overflow from visually hidden cell text. Checked keyboard focus, touch, every service, Reset, disclosure and one initial fetch. Intercepted a 500 at 390px and verified successful Retry.
- The possible credit and service attribution still need confirmation. Physical devices and assistive technologies have not been tested. Phase 06 adds date and search filters.

## 2026-12-16 · Phases 02 and 03 · Local verification

- Added shared contracts, UTC calendars, runtime validation and evidence-preserving normalization in src/lib. Seven-field duplicate matching precedes measurement repair. Ambiguous ties and competing regions are quarantined. The [audit](DATA_AUDIT.md) confirms six issues and 239 accepted observations.
- Added overall, daily and per-service metrics with request-weighted percentages, explicit expected coverage and exact-date single-service p95. Whole-cent conversion rejects fractional cents. Unsafe totals raise RangeError.
- Verified 44,229,319 requests, 167,518 errors and 1,671,325 known cents against independent Python calculations, including all daily and service groups. Both dataset copies remain byte-identical.
- Passed npm run lint, npm run typecheck, npm run build and npm run check. Vitest passed 60 tests across five suites, including 22 normalization and 16 metric tests. Full runs passed in UTC, Asia/Kolkata and America/Los_Angeles. No dependency changes.
- The possible credit and conflicting service label remain unresolved. Phase 04 will introduce the API. The existing dashboard continues to display a static preview.

## 2026-12-16 · Phases 00 and 01 · Local verification

- Audited a documents-only workspace with a supplied JSON snapshot. Initialized one Git repository on main. No prior package scripts, lockfile or application were present.
- Confirmed the 31,344-byte input and review copy have identical SHA-256 digests. The [audit](DATA_AUDIT.md) records six issues, 239 accepted observations under the proposed policy, matching totals and the search regression.
- Added a responsive static preview, loading boundary, keyboard skip link, local font and [design tokens](DESIGN_SYSTEM.md). The browser receives no snapshot records.
- Tested Node 22.23.3, npm 10.9.9, Next.js 16.5.2, React and React DOM 19.3.1, TypeScript 6.0.3, Tailwind CSS 4.3.5, ESLint 10.17.0, Lucide React 1.93.0, Recharts 3.11.3, Geist 1.10.0 and Vitest 5.1.2.
- Used the Next.js Core Web Vitals plugin directly with React Hooks and TypeScript rules for ESLint 10 compatibility. Switched development and build to Webpack after a Turbopack worker socket error.
- Passed npm ci, npm run lint, npm run typecheck, npm test (two tests), npm run build and npm run check. npm audit found zero vulnerabilities. npm listed three transitive optional packages as extraneous after clean installation.
- Verified `npm ci && npm run dev` on port 3000 and `npm run start -- --port 3101` on the production build. Both served HTTP 200 at /. The production raw data URL returned 404.
- Inspected Chromium at 320, 390, 768, 1024, 1280, 1440 and 1920px. No page overflow, failed asset requests, hydration or console errors. Verified the skip link, visible focus and local Geist loading. The original phone, tablet and desktop captures were superseded by the [release screenshots](screenshots/).
- Next work starts with normalization and evidence. API, metrics, dashboard interactions, deployment and publication remain outstanding.

## Initial planning history

### Added

- [PRD.md](PRD.md) defines the morning workflow, three operational metrics, core requirements, all stretches and bonus features.
- [ARCHITECTURE.md](ARCHITECTURE.md) defines the proposed Next.js API contract, data handling rules and client-side calculations.
- [IMPLEMENTATION.md](IMPLEMENTATION.md) includes a time budget, acceptance checks, release checklist and submission guidance.

### Investigated

- Inspected 241 source rows covering October 1–30, 2026. Identified one exact duplicate, one conflicting service label, one absent service-day, two missing latency readings and one negative cost.
- Applied the proposed exclusions in a preliminary Node.js calculation outside the planned application. Counted 239 accepted observations, 44,229,319 requests, 167,518 errors and $16,713.25 in known spend.
- Compared search across October 17–23 and October 24–30. Its weighted error rate increased from 0.84% to 2.70%. Web-gateway lacked sufficient coverage for the same comparison.
- Reviewed public Assure and WAWM product descriptions. Selected an evidence-based attention queue as the optional product idea.

### Decisions

- Keep the raw data intact. Preserve usable fields when only one measurement is suspect.
- Treat the October 19 attribution and October 9 negative cost as unresolved. Show both assumptions in the interface.
- Plan one API and one dashboard, with local filtering for this snapshot. Defer external integrations and persistent incident management.

### Verification status

At planning time these figures were reference calculations. See the dated entries above for subsequent verification.

## Maintaining this log

When work ships, move completed items into a dated version entry. Include the user-visible change, affected assumptions, commands actually run and relevant results. If a data policy changes, update the expected totals and explain the difference. Record known limitations alongside the release.
