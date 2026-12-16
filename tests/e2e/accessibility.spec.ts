import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("axe across dashboard states and overlays", async ({ page }) => {
  test.setTimeout(90000);
  const scan = async (state: string, scope?: string) =>
    test.step(state, async () => {
      const builder = new AxeBuilder({ page });
      if (scope) builder.include(scope);
      const result = await builder.analyze();
      expect
        .soft(
          result.violations.map((v) => [v.id, v.impact, v.nodes.map((n) => n.target)]),
          state,
        )
        .toEqual([]);
    });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await page.locator("#trends").scrollIntoViewIfNeeded();
  await expect(page.locator(".recharts-line-dots circle").first()).toBeAttached();
  await scan("overview");
  await scan("filters", "form");
  await button("Investigate search").click();
  await scan("investigation");
  await button("Close").click();
  await page.getByRole("combobox").selectOption("search");
  await scan("filtered");
  await page.locator("#notes summary").click();
  await button("View all data notes").click();
  await scan("report");
  await button("Data table").click();
  await scan("daily values");
  await button("Share").click();
  await scan("share");
  await button("Close").click();
  await page.getByRole("searchbox").fill("none");
  await scan("empty");
  await page.route("**/api/usage", (route) => route.fulfill({ status: 500 }));
  await page.reload();
  await expect(button("Retry")).toBeVisible();
  await scan("failure");
});
