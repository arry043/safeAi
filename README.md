# Pulse

Know what needs your attention. Pulse is a dashboard for operations teams reviewing a historical snapshot of service usage.

## Run locally

Use Node.js 22.23.3 and npm 10.9.9 (tested). With nvm, run `nvm use` first. No credentials or environment variables are required.

```sh
npm ci && npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Current scope

Phases 00 and 01 cover the [dataset audit](docs/DATA_AUDIT.md) and a responsive dashboard preview. The dates and inventory are static context from the audit. Dashes mean unavailable. The shell does not read the snapshot at runtime.

[Phone](docs/screenshots/390.png) · [Tablet](docs/screenshots/768.png) · [Desktop](docs/screenshots/1440.png)

Phases 02 and 03 add tested TypeScript normalization and analytics under [src/lib](src/lib). Run `npm test` to reproduce the snapshot checks. Phase 04 will expose the API. Dashboard integration, filters, findings, charts and export follow in the [implementation plan](docs/IMPLEMENTATION.md).

## Reading the results

- Of 241 raw observations, one duplicate copy and one conflicting label are excluded. The canonical payments entry remains. A missing gateway day leaves 239 of 240 service-days observed.
- The weighted error rate is 100 × total errors / total requests. Here 167,518 errors across 44,229,319 requests give 0.38%. Zero requests leave the rate unavailable.
- Known spend sums valid integer cents and excludes a possible credit. The total is $16,713.25 across 238 usable costs. Fractional cents are flagged for review.
- Missing measurements remain null. Recorded zeros count. Coverage uses all expected service-days. Daily p95 is available only for one service, and the end-date value requires a reading on that exact day.

## Project guide

- `src/app/` contains the Next.js App Router shell, loading state, icon and global Tailwind CSS styles.
- `src/components/` holds React layout and card components. See the [design system](docs/DESIGN_SYSTEM.md) for Geist and Lucide usage. Recharts is installed for future charts.
- `data/service-usage.json` is the unchanged snapshot, outside public assets.
- `tests/` contains Vitest checks for snapshot integrity, UTC dates, normalization, metrics and real-data regressions.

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
