import { test, expect } from "@playwright/test";
import { legalVersion } from "../../lib/legal";
import { googleRegistrationForCallback } from "../../lib/google-registration";

test("legal documents remain readable and linked on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  for (const [path, title] of [["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"], ["/data-processing", "Data Processing Agreement"], ["/account-data-notice", "Account Data Notice"]]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await expect(page.locator("#contact")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await expect(page.getByRole("navigation", { name: "Footer", exact: true }).getByRole("link", { name: "Privacy", exact: true })).toHaveAttribute("href", "/privacy");
});

test("signup starts unchecked and submits separate affirmative choices with the notice revision", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Your name", { exact: true }).fill("Alex Morgan");
  await page.getByLabel("Workspace name", { exact: true }).fill("Alex’s workspace");
  await page.getByLabel("Email", { exact: true }).fill("alex@example.test");
  await page.getByLabel(/^Password/).fill("A-valid-password-2026");
  const terms = page.getByRole("checkbox", { name: /I am at least 18/ });
  const consent = page.getByRole("checkbox", { name: /I consent to using/ });
  await expect(terms).not.toBeChecked();
  await expect(consent).not.toBeChecked();
  let attempts = 0;
  await page.route("**/api/auth/register", async route => {
    attempts++;
    expect(route.request().postDataJSON()).toMatchObject({ acceptedTerms: true, accountConsent: true, legalVersion });
    await route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "Review test completed." }) });
  });
  await page.getByRole("button", { name: "Create workspace", exact: true }).click();
  expect(attempts).toBe(0);
  await terms.check();
  await page.getByRole("button", { name: "Create workspace", exact: true }).click();
  expect(attempts).toBe(0);
  await consent.check();
  await page.getByRole("button", { name: "Create workspace", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Review test completed." })).toBeVisible();
  expect(attempts).toBe(1);
});

test("Google signup asks for separate consent and binds workspace details to Google OAuth state", async ({ page, context }) => {
  test.skip(!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET, "Google OAuth placeholders are required");
  await page.goto("/sign-up");
  await page.getByRole("button", { name: "Sign up with Google" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveCount(0);
  const googleConsent = page.getByRole("checkbox", { name: /I agree to use my Google email/ });
  await expect(googleConsent).not.toBeChecked();
  await page.getByLabel("Your name", { exact: true }).fill("Google Signup");
  await page.getByLabel("Workspace name", { exact: true }).fill("Google Signup Workspace");
  await page.getByRole("checkbox", { name: /I am at least 18/ }).check();
  await page.getByRole("checkbox", { name: /I consent to using/ }).check();
  await googleConsent.check();
  await page.route("https://accounts.google.com/**", route => route.fulfill({ body: "Google signup" }));
  const [outbound] = await Promise.all([
    page.waitForRequest("https://accounts.google.com/**"),
    page.getByRole("button", { name: "Continue to Google" }).click(),
  ]);
  expect(new URL(outbound.url()).searchParams.get("flow")).toBeNull();
  const cookies = await context.cookies();
  const intent = cookies.find(cookie => cookie.name === "d3crm-google-registration");
  const state = cookies.find(cookie => cookie.name === "next-auth.state");
  expect(intent?.httpOnly).toBe(true);
  expect(googleRegistrationForCallback(intent?.value, state?.value)?.organization).toBe("Google Signup Workspace");
  expect(googleRegistrationForCallback(intent?.value, "other")).toBeNull();
});
