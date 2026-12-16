import { test, expect } from "@playwright/test";

for (const failure of ["500", "invalid JSON", "invalid shape", "offline"]) {
  test(failure + " recovers with one retry", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/usage", (route) => {
      if (++calls > 1) return route.continue();
      if (failure === "offline") return route.abort();
      if (failure === "invalid shape") return route.fulfill({ json: {} });
      return route.fulfill({ status: failure === "500" ? 500 : 200, body: "internal detail" });
    });
    await page.goto("/");
    const alert = page.getByRole("alert").filter({ hasText: "Unable to load" });
    await expect(alert).toBeVisible();
    await expect(alert).not.toContainText("internal detail");
    await expect(page.locator(".value")).toHaveCount(0);
    await page.getByRole("button", { name: "Retry" }).evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
    await page.getByRole("combobox").selectOption("search");
    await expect(page.getByText("6,930,654", { exact: true }).first()).toBeVisible();
    expect(calls).toBe(2);
  });
}

test("slow response leaves the skeleton visible until data arrives", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/usage", async (route) => {
    await gate;
    await route.continue();
  });
  const pending = page.waitForRequest("**/api/usage");
  await page.goto("/");
  await pending;
  await expect(page.getByText("Loading service overview…")).toBeAttached();
  await expect(page.locator(".value")).toHaveCount(0);
  release();
  await expect(page.getByRole("combobox")).toBeVisible();
});

test("clipboard denial selects the URL for manual copying", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("blocked")) },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Share" }).click();
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Copy the selected link manually.")).toBeVisible();
  await expect(page.getByText("Link copied.")).toHaveCount(0);
  expect(
    await page
      .getByRole("dialog")
      .getByRole("textbox")
      .evaluate((e: HTMLInputElement) => e.selectionStart === 0 && e.selectionEnd === e.value.length),
  ).toBe(true);
});

test("rapid edits and dialogs stay local and restore scroll", async ({ page }) => {
  const errors: string[] = [];
  let calls = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) errors.push(m.text());
  });
  page.on("request", (r) => {
    if (r.url().endsWith("/api/usage")) calls++;
  });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const service of ["ledger", "auth-api", "search", ""])
    await page.getByRole("combobox").selectOption(service);
  for (const q of ["a", "ap", "api", "junk", ""]) await page.getByRole("searchbox").fill(q);
  for (const name of ["Last 7 days", "Last 14 days", "Full period"]) await button(name).click();
  for (const name of ["Requests", "Known spend", "Error rate"])
    await page.locator("#trends").getByRole("button", { name, exact: true }).click();
  for (const name of [
    "Errors",
    "Errors",
    "Investigate search",
    "Close",
    "Share",
    "Close",
    "Export CSV",
    "Close",
  ])
    await button(name).click();
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
  await expect(page.locator(".value")).toHaveText(["44,229,319", "0.38%", "$16,713.25"]);
  await expect(page).toHaveURL("/");
  expect(calls).toBe(1);
  expect(errors).toEqual([]);
});
