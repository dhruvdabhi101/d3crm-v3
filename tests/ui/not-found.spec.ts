import { expect, test } from "@playwright/test";

test("a missing URL returns a usable 404 on desktop and mobile", async ({ page }) => {
  for (const width of [768, 414, 375, 320]) {
    await page.setViewportSize({ width, height: 720 });
    const response = await page.goto("/missing-page-test");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await expect(page.getByRole("link", { name: "Open workspace" })).toHaveAttribute("href", "/dashboard");
  await page.getByRole("link", { name: "Go to homepage" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("a missing guide uses the custom page", async ({ page }) => {
  const response = await page.goto("/guides/missing-guide-test");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
});
