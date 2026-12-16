# Pulse dataset audit · 16 December 2026

The supplied snapshot arrived as `service-usage.json`. The review copy is [data/service-usage.json](../data/service-usage.json). Both contain 31,344 bytes with SHA-256 `b819e48538d09905f4a7a8b7c9cafab2da390ae0dc642480c698ec87220412c3`.

An independent read-only Python check parsed the original as a valid JSON array of 241 objects. All 30 calendar dates from October 1 through 30, 2026 occur. There are no missing or extra fields, unexpected types, invalid dates, empty identifiers or non-finite numbers.

| Field | Observed type and meaning | Validation |
| --- | --- | --- |
| date | String, daily key | Real ISO calendar day |
| service | String, raw identifier | Nine spellings, eight identities after trimming and lowercasing |
| region | String, deployment region | Four values, one consistent region per identity |
| requests | Integer, daily traffic | All positive safe integers |
| errors | Integer, failed requests | Nonnegative, never above requests |
| p95_ms | Integer or null, daily 95th percentile in ms | 239 positive, two null, no zeros |
| cost_usd | Number, daily dollars | One negative, no missing or null amounts |

| Region | Raw labels with row counts | Accepted days |
| --- | --- | --- |
| ap-south-1 | auth-api (30), ledger (30), notifications (30), payments-api (31), Payments-API (1), web-gateway (29) | 30 each except web-gateway (29) |
| ap-southeast-1 | search (30) | 30 |
| eu-west-1 | reports (30) | 30 |
| us-east-1 | media-resize (30) | 30 |

No region deviates from its service's recurring mapping. This assumes one region per service because the source supplies no independent region registry.

## Evidence and applied treatment

Positions are one-based array indices. Compare all seven original fields before grouping distinct records by normalized service and date. The case variant collides with an existing payments key. Its attribution remains unresolved.

| October | Position | Finding and impact |
| --- | --- | --- |
| 5 | 38 | media-resize lacks p95. Leave a latency gap and retain 56,975 requests and $76.88. |
| 9 | 67 | search reports −$130.28. A credit is possible. Exclude only the amount until confirmed, label spend partial and retain 273,809 requests. |
| 12 | 90, 91 | Exact payments-api duplicate. Count once to avoid adding 92,895 requests, 280 errors and $92.04 twice. |
| 15 | 114 | auth-api lacks p95. Preserve 179,434 requests and $42.26 without imputing latency. |
| 19 | 147, 152 | Prefer the unique exact payments-api spelling (95,398 requests, 445 errors, 183 ms, $96.98). Quarantine Payments-API (588,035 requests, 737 errors, 46 ms, $147.03). Both report ap-south-1. |
| 19 | Absent | web-gateway has no reading. Volume alone cannot establish ownership of row 152. Leave coverage incomplete and skip its affected weekly comparison. |

## Independent reference results

The inclusive calendar gives 8 × 30 = 240 expected keys. Removing one copy and quarantining one conflict leaves 239 observations, 237 usable latencies and 238 usable amounts. Decimal arithmetic yielded $16,713.25 known spend. The weighted error rate is 167,518 / 44,229,319 × 100 = 0.378749% rounded to six decimals, or **0.38%** for display. All requested reference checks matched.

| Search window | Errors | Requests | Weighted rate |
| --- | ---: | ---: | ---: |
| Oct 17–23 | 13,495 | 1,605,568 | 0.8405125% |
| Oct 24–30 | 42,156 | 1,564,182 | 2.6950828% |

Subtracting the full ratios before rounding gives **+1.85 percentage points**. Search p95 rose from 225 ms on Oct 20 to 1,389 ms on Oct 30, with a brief dip on Oct 25. The peak exceeds five times its median. Preserve this potential incident and compare with deployment logs before inferring a cause.

As an exploratory screen, compare accepted daily readings with each service's median. Traffic and usable costs fell within 0.54–1.21×, and usable cost per thousand requests stayed within 0.93–1.07×. All eight services had lower median weekend traffic. This shared pattern looks like ordinary variation. Only search exceeded twice its median latency. These screens do not determine validity.

## Verified implementation · Phases 02 and 03

The normalizer reproduced the six findings above, including the separate attribution conflict and coverage gap. Row 67 retains its traffic and latency. Its cost is null, with −$130.28 preserved in evidence. Changing input order preserved accepted values.

| Coverage | Available | Unavailable | Percent of expected |
| --- | ---: | ---: | ---: |
| Observations | 239 | 1 | 99.58% |
| Costs | 238 | 2 | 99.17% |
| Latencies | 237 | 3 | 98.75% |

A separate Python calculation used the audited source positions and decimal USD arithmetic. All accepted rows, issue categories and positions, eight service totals, 30 daily totals and both search windows matched. Search spend was $791.39 for October 17–23 and $782.03 for October 24–30.

Final SHA-256 matches the original exactly, `b819e48538d09905f4a7a8b7c9cafab2da390ae0dc642480c698ec87220412c3`. A byte comparison also passed. Confirm the possible credit, conflicting identity and single-region assumption with the data owner.

See [release verification](QA_REPORT.md) for independent checks and current limitations.
