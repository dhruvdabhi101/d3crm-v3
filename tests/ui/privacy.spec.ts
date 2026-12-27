import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { encode } from "next-auth/jwt";
import { hash } from "bcryptjs";
import { randomUUID } from "node:crypto";
import { googleSignInNoticeVersion, legalVersion } from "../../lib/legal";

const dbUrl = new URL(process.env.DATABASE_URL ?? "http://missing");
const base = process.env.NEXTAUTH_URL ?? "http://missing";
if (!["localhost", "127.0.0.1"].includes(dbUrl.hostname) || !dbUrl.pathname.endsWith("_test") || !["localhost", "127.0.0.1"].includes(new URL(base).hostname)) throw new Error("UI checks require an isolated local test database and server.");
const db = new PrismaClient();
const suffix = randomUUID();
const signupEmail = `privacy-signup-${suffix}@example.test`;
const legacyEmail = `privacy-legacy-${suffix}@example.test`;
let signupUserId = "", legacyUserId = "", legacyOrgId = "", token = "";

test.beforeAll(async () => {
  // A "legacy" account predating consent capture: no acceptance fields, no ledger rows.
  const legacy = await db.user.create({ data: { name: "Priya Legacy", email: legacyEmail, passwordHash: await hash("UI-Test-Password2026!", 12), emailVerifiedAt: new Date(), memberships: { create: { role: "OWNER", organization: { create: { name: `Privacy ${suffix}`, slug: `privacy-${suffix}` } } } } } });
  legacyUserId = legacy.id;
  legacyOrgId = (await db.organizationMember.findFirstOrThrow({ where: { userId: legacy.id } })).organizationId;
  token = await encode({ token: { id: legacy.id, sessionVersion: legacy.sessionVersion, name: legacy.name, email: legacyEmail }, secret: process.env.NEXTAUTH_SECRET!, maxAge: 3600 });
});

test.afterAll(async () => {
  if (legacyOrgId) await db.organization.delete({ where: { id: legacyOrgId } });
  if (legacyUserId) await db.user.delete({ where: { id: legacyUserId } });
  if (signupUserId) {
    const membership = await db.organizationMember.findFirst({ where: { userId: signupUserId } });
    if (membership) await db.organization.delete({ where: { id: membership.organizationId } });
    await db.user.delete({ where: { id: signupUserId } });
  }
  await db.rateLimit.deleteMany({});
  await db.$disconnect();
});

test("signup records append-only consent evidence", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Your name", { exact: true }).fill("Sam Signer");
  await page.getByLabel("Workspace name", { exact: true }).fill("Signer studio");
  await page.getByLabel("Email", { exact: true }).fill(signupEmail);
  await page.getByLabel(/^Password/).fill("A-valid-password-2026");
  await page.getByRole("checkbox", { name: /I am at least 18/ }).check();
  await page.getByRole("checkbox", { name: /I consent to using/ }).check();
  await page.getByRole("button", { name: "Create workspace", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const signup = await db.user.findUniqueOrThrow({ where: { email: signupEmail }, include: { consentRecords: true } });
  signupUserId = signup.id;
  expect(signup.termsVersion).toBe(legalVersion);
  expect(signup.accountNoticeVersion).toBe(legalVersion);
  expect(signup.consentRecords.map(record => [record.purpose, record.action]).sort()).toEqual([["ACCOUNT", "GRANT"], ["TERMS", "GRANT"]]);
  expect(signup.consentRecords.every(record => record.noticeVersion === legalVersion && record.channel === "signup")).toBe(true);
});

test.describe("legacy account consent lifecycle", () => {
  // Forms submit through server actions once the page hydrates; on a dev server the
  // client bundle can land after first paint, so wait for the network to settle.
  const open = async (page: import("@playwright/test").Page, path: string) => {
    await page.goto(path, { waitUntil: "networkidle" });
    if (path === "/settings/privacy") await expect(page.getByRole("heading", { name: "Privacy", exact: true })).toBeVisible();
  };

  test.beforeEach(async ({ context }) => { await context.addCookies([{ name: "next-auth.session-token", value: token, url: base, httpOnly: true, sameSite: "Lax" }]); });

  test("legacy account sees the re-notice banner until it accepts the current revision", async ({ page }) => {
    await open(page, "/dashboard");
    await expect(page.locator(".renotice-banner")).toBeVisible();
    await page.locator(".renotice-banner").getByRole("link").click();
    await expect(page).toHaveURL(/\/settings\/privacy$/);
    await page.getByRole("checkbox", { name: /I am at least 18/ }).check();
    await page.getByRole("checkbox", { name: /I consent to using/ }).check();
    await page.getByRole("button", { name: "Confirm and continue" }).click();
    await expect(page.getByRole("status")).toContainText("Recorded your acceptance", { timeout: 15000 });
    await expect.poll(async () => (await db.user.findUniqueOrThrow({ where: { id: legacyUserId } })).termsVersion).toBe(legalVersion);
    await expect.poll(async () => await db.consentRecord.count({ where: { userId: legacyUserId } })).toBe(2);
    await open(page, "/dashboard");
    await expect(page.locator(".renotice-banner")).toHaveCount(0);
  });

  test("withdrawal is one confirmed action that opens a closure request", async ({ page }) => {
    await db.user.update({
      where: { id: legacyUserId },
      data: {
        googleSubject: randomUUID(),
        googleConsentAt: new Date(),
        consentRecords: {
          create: { purpose: "GOOGLE_SIGN_IN", action: "GRANT", noticeVersion: googleSignInNoticeVersion, channel: "settings" },
        },
      },
    });
    await open(page, "/settings/privacy");
    await page.getByRole("checkbox", { name: /Withdraw my account-data consent/ }).check();
    await page.getByRole("button", { name: "Withdraw consent" }).click();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("status")).toHaveCount(0);
    await page.getByRole("button", { name: "Withdraw consent" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Withdraw consent", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Consent withdrawn", { timeout: 15000 });
    await expect.poll(async () => (await db.user.findUniqueOrThrow({ where: { id: legacyUserId } })).accountConsentAt).toBe(null);
    const account = await db.user.findUniqueOrThrow({ where: { id: legacyUserId } });
    expect(account.googleSubject).toBeNull();
    expect(account.googleConsentAt).toBeNull();
    const ledger = await db.consentRecord.findMany({ where: { userId: legacyUserId, purpose: "ACCOUNT" }, orderBy: { createdAt: "asc" } });
    expect(ledger.map(record => record.action)).toEqual(["GRANT", "WITHDRAW"]);
    const request = await db.privacyRequest.findFirstOrThrow({ where: { userId: legacyUserId, kind: "WITHDRAWAL" } });
    expect(request.status).toBe("OPEN");
    await open(page, "/dashboard");
    await expect(page.locator(".renotice-banner")).toHaveCount(0);
  });

  test("grievance, name correction, and nomination land in the register", async ({ page }) => {
    await open(page, "/settings/privacy");
    await page.getByLabel("What went wrong?").fill("The enquiry alert email arrived late last week.");
    await page.getByRole("button", { name: "File grievance" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Grievance filed" })).toBeVisible({ timeout: 15000 });
    const grievance = await db.privacyRequest.findFirstOrThrow({ where: { userId: legacyUserId, kind: "GRIEVANCE" } });
    const days = (grievance.dueAt.getTime() - grievance.createdAt.getTime()) / 86400_000;
    expect(days).toBeGreaterThan(89.9);
    expect(days).toBeLessThanOrEqual(90.1);

    await page.getByLabel("Your name", { exact: true }).fill("Priya Renamed");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect.poll(async () => (await db.user.findUniqueOrThrow({ where: { id: legacyUserId } })).name).toBe("Priya Renamed");

    await page.getByLabel("Nominee name", { exact: true }).fill("Arun Legacy");
    await page.getByLabel("Nominee email", { exact: true }).fill("arun@example.test");
    await page.getByLabel("Relationship", { exact: true }).fill("Spouse");
    await page.getByRole("button", { name: "Save nominee" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Nominee saved" })).toBeVisible({ timeout: 15000 });
    const account = await db.user.findUniqueOrThrow({ where: { id: legacyUserId } });
    expect(account.nomineeName).toBe("Arun Legacy");
    expect(account.nomineeEmail).toBe("arun@example.test");
    await expect.poll(async () => await db.privacyRequest.count({ where: { userId: legacyUserId, kind: "NOMINATION" } })).toBe(1);
  });

  test("account export returns the consent history and processor list", async ({ page }) => {
    await open(page, "/settings/privacy");
    const response = await page.request.get("/api/account/export");
    expect(response.status()).toBe(200);
    const payload = await response.json();
    expect(payload.account.email).toBe(legacyEmail);
    expect(payload.consentHistory.map((record: { purpose: string; action: string }) => [record.purpose, record.action]).sort()).toEqual([
      ["ACCOUNT", "GRANT"], ["ACCOUNT", "WITHDRAW"], ["GOOGLE_SIGN_IN", "GRANT"], ["GOOGLE_SIGN_IN", "WITHDRAW"], ["TERMS", "GRANT"],
    ]);
    expect(payload.account.googleAccountId).toBeNull();
    expect(payload.sharedWith).toEqual(expect.arrayContaining([expect.objectContaining({ processor: "Google (optional sign-in)" })]));
    expect(payload.privacyRequests.map((item: { kind: string }) => item.kind).sort()).toEqual(["GRIEVANCE", "NOMINATION", "WITHDRAWAL"]);
  });
});
