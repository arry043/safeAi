# Pulse | Changelog

This log records completed work. Planned features and unchecked tasks live in [IMPLEMENTATION.md](IMPLEMENTATION.md). No application release has been verified.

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
- Inspected Chromium at 320, 390, 768, 1024, 1280, 1440 and 1920px. No page overflow, failed asset requests, hydration or console errors. Verified the skip link, visible focus and local Geist loading. [Screenshots](screenshots/) cover phone, tablet and desktop.
- Next work starts with normalization and evidence. API, metrics, dashboard interactions, deployment and publication remain outstanding.

## Unreleased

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

The figures above are reference calculations. The proposed Next.js application, automated suite, production build, public repository and live deployment remain unverified. No submission has been made.

## Maintaining this log

When work ships, move completed items into a dated version entry. Include the user-visible change, affected assumptions, commands actually run and relevant results. If a data policy changes, update the expected totals and explain the difference. Record known limitations alongside the release.
