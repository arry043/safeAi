import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const full = ["44,229,319", "0.38%", "$16,713.25"];
const week = ["1,564,182", "2.70%", "$782.03"];
function controls(page: Page) {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const dates = async (start: string, end: string) => {
    await page.getByLabel("From", { exact: true }).fill("2026-10-" + start);
    await page.getByLabel("Through", { exact: true }).fill("2026-10-" + end);
  };
  return {
    button,
    dates,
    service: page.getByRole("combobox", { name: "Service" }),
    query: page.getByRole("searchbox"),
    values: page.locator(".value"),
    dialog: page.getByRole("dialog"),
    rows: page.getByRole("table", { name: "Service breakdown" }).getByRole("rowheader"),
    metric: (name: string) => page.locator("#trends").getByRole("button", { name, exact: true }),
  };
}

test("first load and keyboard investigation", async ({ page }) => {
  const { values, rows, button, dialog } = controls(page);
  const response = page.waitForResponse("**/api/usage");
  await page.goto("/");
  expect((await response).status()).toBe(200);
  await expect(values).toHaveText(full);
  await expect(page.locator("#date-help")).toContainText(/October 1.*30, 2026/);
  await expect(rows).toHaveText([
    "search",
    "notifications",
    "web-gateway",
    "media-resize",
    "payments-api",
    "auth-api",
    "ledger",
    "reports",
  ]);
  await expect(page.locator("#notes summary")).toContainText("6 issues");
  const trigger = button("Investigate search");
  await trigger.press("Enter");
  for (const text of [
    "October 17",
    "October 24",
    "1,605,568",
    "1,564,182",
    "13,495",
    "42,156",
    "+1.85",
    "1,389 ms",
    "9,911",
    "276,439",
  ])
    await expect(dialog).toContainText(text);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(values).toHaveText(full);
  await button("auth-api").click();
  await expect(dialog).toContainText("Increase under 0.01");
});

test("filters intersect and invalid drafts preserve the applied range", async ({ page }) => {
  const { button, dates, service, query, values, rows } = controls(page);
  await page.goto("/");
  await button("Last 14 days").click();
  await query.fill(" API ");
  await expect(rows).toHaveCount(2);
  await service.selectOption("payments-api");
  await expect(rows).toHaveText(["payments-api"]);
  await dates("19", "19");
  await button("Apply").click();
  await expect(values).toHaveText(["95,398", "0.47%", "$96.98"]);
  await dates("30", "19");
  await expect(button("Apply")).toBeDisabled();
  await expect(page.getByLabel("From", { exact: true })).toHaveAttribute("aria-invalid", "true");
  await expect(values).toHaveText(["95,398", "0.47%", "$96.98"]);
  await button("Clear search").click();
  await button("Reset").click();
  await expect(values).toHaveText(full);
  await service.selectOption("ledger");
  await query.fill("auth");
  await expect(rows).toHaveCount(0);
  await button("Reset filters").click();
  await expect(rows).toHaveCount(8);
});

test("missing day and all six sources of uncertainty", async ({ page }) => {
  const { button, dialog, service, values } = controls(page);
  await page.goto("/?service=web-gateway&from=2026-10-19&to=2026-10-19");
  await expect(values).toHaveText(Array(3).fill("—Unavailable"));
  await expect(button("Export CSV")).toBeDisabled();
  await page.locator("#attention").getByRole("link", { name: "Review data notes" }).click();
  const issues = page.locator("#notes li button");
  await expect(issues).toHaveText(["Missing observation"]);
  await button("View all data notes").click();
  const evidence = [
    ["Row 38"],
    ["-$130.28"],
    ["Row 90", "Row 91"],
    ["Row 114"],
    ["95,398", "588,035", "Quarantined"],
    ["No accepted observation"],
  ];
  await expect(issues).toHaveCount(6);
  for (const [i, parts] of evidence.entries()) {
    await issues.nth(i).click();
    for (const text of parts) await expect(dialog).toContainText(text);
    await button("Close").click();
  }
  await button("View current selection").click();
  await expect(service).toHaveValue("web-gateway");
  await button("Reset").click();
  await expect(values).toHaveText(full);
});

test("a missing P95 creates a gap without hiding traffic", async ({ page }) => {
  const { service, metric } = controls(page);
  await page.goto("/?service=media-resize&from=2026-10-04&to=2026-10-06");
  await metric("Daily P95").press("Enter");
  const dots = page.locator(".recharts-line-dots circle");
  await expect(dots).toHaveCount(3);
  await expect(dots.nth(1)).toHaveAttribute("r", "0");
  await metric("Requests").click();
  await expect(dots.nth(1)).toHaveAttribute("r", "2.5");
  await metric("Data table").click();
  const day = page.getByRole("table", { name: "Daily readings" }).getByRole("row").nth(2);
  await expect(day).toContainText("56,975");
  await expect(day).toContainText("Unavailable");
  await metric("Daily P95").click();
  await service.selectOption("");
  await expect(metric("Error rate")).toHaveAttribute("aria-pressed", "true");
});

test("numeric sorting, nulls last and row identity", async ({ page }) => {
  const { rows, dialog } = controls(page);
  await page.goto("/");
  const sort = (name: string) =>
    page.getByRole("columnheader", { name, exact: true }).getByRole("button").click();
  for (const [column, first] of [
    ["Requests", "reports"],
    ["Requests", "web-gateway"],
    ["Error rate", "web-gateway"],
    ["Known spend", "notifications"],
    ["Days observed", "web-gateway"],
  ]) {
    await sort(column);
    await expect(rows.first()).toHaveText(first);
  }
  await rows.first().getByRole("button").click();
  await expect(dialog).toContainText("29 / 30");
  await page.goto("/?from=2026-10-09&to=2026-10-09");
  for (const direction of ["ascending", "descending"]) {
    await sort("Known spend");
    await expect(page.getByRole("columnheader", { name: "Known spend" })).toHaveAttribute(
      "aria-sort",
      direction,
    );
    await expect(rows.last()).toHaveText("search");
  }
});

test("copy, reopen, refresh and navigate a weekly selection", async ({ page, context }) => {
  const { service, button, metric, values } = controls(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text;
        },
      },
    }),
  );
  await page.goto("/");
  await service.selectOption("search");
  await button("Last 7 days").click();
  await metric("Known spend").click();
  await button("Share").click();
  await button("Copy link").click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const url = await page.locator("body").getAttribute("data-copied");
  expect(url).toBe(page.url());
  const other = await context.newPage();
  await other.goto(url!);
  for (const refresh of [false, true]) {
    if (refresh) await other.reload();
    const c = controls(other);
    await expect(c.service).toHaveValue("search");
    await expect(c.values).toHaveText(week);
    await expect(c.metric("Known spend")).toHaveAttribute("aria-pressed", "true");
    await expect(c.button("Last 7 days")).toHaveAttribute("aria-pressed", "true");
  }
  await button("Close").click();
  await page.goBack();
  await expect(metric("Error rate")).toHaveAttribute("aria-pressed", "true");
  await page.goForward();
  await expect(metric("Known spend")).toHaveAttribute("aria-pressed", "true");
  await expect(values).toHaveText(week);
});

test("weekly CSV contains only the selected ordered observations", async ({ page }) => {
  const { button, values } = controls(page);
  await page.goto("/?service=search&from=2026-10-24&to=2026-10-30&metric=rate");
  await expect(values).toHaveText(week);
  await expect(page.locator("#attention")).toContainText("14 complete");
  await button("Export CSV").click();
  const pending = page.waitForEvent("download");
  await button("Download CSV").click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("pulse-search-2026-10-24-to-2026-10-30.csv");
  const [header, ...lines] = (await readFile(await file.path(), "utf8")).trimEnd().split(/\r?\n/);
  expect(header).toBe("date,service,region,requests,errors,p95_ms,cost_usd,flags");
  // This specific fixture contains no quoted fields.
  const rows = lines.map((line) => line.split(","));
  expect(rows).toHaveLength(7);
  rows.forEach(([date, service], i) => expect([date, service]).toEqual(["2026-10-" + (24 + i), "search"]));
  const sum = (index: number) => rows.reduce((n, row) => n + Number(row[index].replace(".", "")), 0);
  expect([sum(3), sum(4), sum(6)]).toEqual([1564182, 42156, 78203]);
});
