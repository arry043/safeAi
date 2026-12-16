# Pulse | Product requirements

**Status** Proposed release · **Audience** Operations lead · **Time target** About 60 minutes

An operations lead has ten minutes each morning. The first screen should answer three questions. Which service needs attention? What changed? Can I trust the numbers?

The [architecture](ARCHITECTURE.md) describes how to calculate the answers. The [implementation plan](IMPLEMENTATION.md) defines the build order and checks. The [changelog](CHANGELOG.md) records actual progress.

## 1. Morning workflow

1. Open the dashboard on the full snapshot, October 1–30, 2026. Show the date of the latest observation. Avoid “live” and “today” because this is historical data.
2. Read the three headline metrics and the first item in **Needs attention** without scrolling on a typical laptop.
3. Open **Investigate search**. Compare two weeks, inspect daily error rates and latency, and see the dates supporting the flag.
4. Check coverage before reporting the issue. Copy a filtered link for a teammate or export the rows used in the analysis.
5. Clear filters and return to the overview without reloading.

**Usability target** Give a reviewer the page without a tour. Within one minute they should identify search, describe the change and find the evidence. This is a target to test, not a measured result.

## 2. Scope and priorities

The assignment makes the stretches optional. This plan includes all of them. Bonus work follows a runnable, tested core. The IDs connect requirements to acceptance checks.

| ID | Scope | User-visible result |
| --- | --- | --- |
| C1 | Core | A small read-only API supplies the page from the provided JSON. A clean checkout starts with one command. |
| C2 | Core | Requests, weighted error rate and known spend reflect the selected services and dates. |
| C3 | Core | A service selector offers All services and eight canonical names. Reset restores the initial view. |
| S1 | Stretch | Inclusive date range, last 7 days, last 14 days and full-period shortcuts. |
| S2 | Stretch | Case-insensitive service search with clear, no-match and reset states. |
| S3 | Stretch | Automatic deterioration detection with baseline dates, supporting counts and a stated threshold. |
| S4 | Stretch | Automated tests exercise data cleaning, calculations and filter boundaries. |
| B1 | Bonus | Attention Queue and keyboard-accessible evidence drawer. |
| B2 | Bonus | Interactive daily chart, sortable breakdown and visible data-quality report. |
| B3 | Bonus | Shareable URL state and CSV download for the current selection. |
| B4 | Bonus | Responsive layout, accessible controls and resilient loading, empty and retry states. |

## 3. What the numbers mean

| Card | Display | Decision |
| --- | --- | --- |
| Total requests | Sum of observed requests, with reporting coverage | Did workload change, or are readings missing? |
| Error rate | Total errors divided by total requests, with the error count underneath | How much traffic was affected? |
| Known spend | Sum of accepted USD amounts, with the number of missing or excluded costs | Which service merits a cost review? |

Display percentages to two decimals, USD to cents and counts with separators. Keep full precision for all comparisons. Show an em dash for unavailable values. A recorded zero remains zero.

**Reference result** Under the policy below, all services across 30 days yield **44,229,319 requests**, **167,518 errors (0.38%)** and **$16,713.25 known spend**. The dataset covers 239 of 240 expected service-days. Only 238 have accepted cost values. The three cards must visibly qualify partial coverage.

## 4. Screen behavior

### Filters

- Default to the complete data window. Presets end on the last dataset date. Both endpoints count. A single day is valid.
- Intersect the service dropdown with a trimmed, case-insensitive substring search on canonical names. All panels and the export use the same selection. Preserve the full dropdown list.
- Identify inverted or out-of-range dates beside the inputs. Keep the last valid results visibly labeled until corrected. Provide a clear reset action.
- Distinguish “No services match” from “No readings for this date.” Keep relevant quality notes visible for a missing service-day. Never represent an empty selection as healthy.

### Attention Queue and evidence

Show performance regressions first, ranked by percentage-point increase. Show data issues separately with dates and affected services. Group repetitive issues and let the user expand them. Each item must explain its basis and offer an action.

For each service, compare its last seven selected calendar days with the previous seven. Require complete observations and positive total requests in both windows. Flag an increase of **at least 0.50 percentage points**. This is a transparent demo threshold, not a company SLA. Short or incomplete windows get an explicit comparison-unavailable message.

Example for the full snapshot, calculated before formatting:

> **Investigate search**  
> Error rate rose from 0.84% (Oct 17–23) to 2.70% (Oct 24–30), up 1.85 percentage points. The latest week had 42,156 errors across 1,564,182 requests. Check the dates with the highest error rates against latency and deployment logs.

The drawer shows both periods, daily evidence, region, coverage and next step. On Oct 30 search recorded 9,911 errors and a daily p95 of 1,389 ms. These observations do not establish a cause. A quality item instead shows the source values, treatment and effect on totals. Closing restores focus and preserves filters.

### Chart and service table

- Use one chart with metric tabs for error rate, requests, known spend and daily p95. Show p95 only for one service. Explain why the all-service percentile is unavailable.
- Label axes and units, show exact dates and values on hover or focus, and leave gaps for unknown readings. Mark partial daily aggregates. Provide a daily data table as an accessible alternative.
- List service, region, requests, errors, error rate, end-date p95, known spend and observed days. Default to descending error count. Sort numeric values numerically, missing values last. Selecting a service opens its evidence.
- On small screens stack cards and use a full-width detail view. Allow horizontal scrolling inside the table only. Include text labels for status and visible keyboard focus.

### Sharing and export

Copy link restores the selected service, dates, search and chart metric on reload. Display a selectable URL if clipboard access fails. Export one row per accepted service-day in the selection, including quality flags. Leave missing numeric cells blank. Disable export when there are no rows. Explain that excluded records are available in Data notes.

## 5. Data quality decisions

Source is the [provided snapshot](../data/service-usage.json). Keep the original 241 rows unchanged.

| Date in October | Observed issue | Treatment |
| --- | --- | --- |
| 5 and 15 | Missing p95 for media-resize and auth-api respectively | Keep traffic and cost. Show gaps for latency. |
| 9 | Search cost is −$130.28 | Could be a credit. Omit only this cost pending confirmation. Label spend partial. |
| 12 | Identical payments-api row repeated | Count it once and report the duplicate. |
| 19 | Payments-API and payments-api have different numbers. Web-gateway is missing. | Keep the exact canonical entry. Quarantine the mixed-case row for review. Do not assign its 588,035 requests to another service. Report the gap separately. |

Each treatment is a reviewable assumption. A corrected feed should remove its warning automatically. Preserve genuine traffic and latency spikes.

## 6. Inspiration and boundaries

[Assure](https://frty2.ai/assure) pairs uncertain inspections with evidence for a reviewer. [WAWM](https://frty2.ai/wawm) brings work into a shared inbox. Pulse borrows both ideas by presenting a short queue with evidence behind each decision. This design uses the public product descriptions and makes no claim about their internal interfaces.

No account system, database, external AI calls, live monitoring, notification delivery or incident write-back is needed. A flag is a prompt for review. It does not imply an outage.

## 7. Release criteria

All core and stretch IDs must pass the checks in IMPLEMENTATION.md for the intended release. Verify each bonus separately. If the hour ends early, report unfinished IDs explicitly. A reviewer should be able to run the app, reproduce the figures, inspect the assumptions and understand one proposed improvement. Aim to provide both a public repository and working deployment. The form accepts either.

See [release verification](QA_REPORT.md) for independent checks and current limitations.
