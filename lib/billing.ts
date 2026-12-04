import { FormStatus, type Organization, type Prisma } from "@prisma/client";
import { appUrl, RequestError, safeEqual, webhookSignature } from "./security.ts";

function productionDodoTestStage() {
  return process.env.NODE_ENV === "production" && process.env.DODO_PAYMENTS_ENVIRONMENT !== "live_mode" &&
    Boolean(process.env.DODO_PAYMENTS_ENVIRONMENT === "test_mode" || process.env.DODO_PAYMENTS_API_KEY || process.env.DODO_PAYMENTS_WEBHOOK_KEY || process.env.DODO_PRO_PRODUCT_ID || process.env.DODO_TEST_WORKSPACE_ID);
}

export function stripeConfigured() {
  return !productionDodoTestStage() && process.env.BILLING_ENABLED === "true" && Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && process.env.STRIPE_PRO_PRICE_ID);
}

export function dodoWebhookConfigured() {
  return process.env.BILLING_ENABLED === "true" && Boolean(process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PAYMENTS_WEBHOOK_KEY && process.env.DODO_PRO_PRODUCT_ID) &&
    (!productionDodoTestStage() || Boolean(process.env.DODO_TEST_WORKSPACE_ID?.trim()));
}

export function dodoConfigured(organizationId: string) {
  return dodoWebhookConfigured() && (!productionDodoTestStage() || organizationId === process.env.DODO_TEST_WORKSPACE_ID?.trim());
}

export function billingConfigured(organizationId: string) { return dodoConfigured(organizationId) || stripeConfigured(); }

export async function lockWorkspaceBilling(tx: Prisma.TransactionClient, organizationId: string) {
  const key = `workspace-billing:${organizationId}`;
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

function positiveLimit(value: string | undefined, fallback: number) {
  const number = Number(value); return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

export function planLimits(plan: "FREE" | "PRO", organizationId: string) {
  const forms = plan === "FREE" ? 1 : stripeConfigured() && !dodoConfigured(organizationId) ? positiveLimit(process.env.PRO_FORM_LIMIT, 50) : Infinity;
  return { forms };
}

export function monthStart() { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)); }

export function usageSummary(organization: Pick<Organization, "usageMonth" | "monthlySubmissions">) {
  const start = monthStart();
  return { count: organization.usageMonth >= start ? organization.monthlySubmissions : 0 };
}

export async function checkQuota(tx: Prisma.TransactionClient, organizationId: string, operation: "forms" | { submissionFormId: string }) {
  const organizations = await tx.$queryRaw<Organization[]>`SELECT * FROM "Organization" WHERE id = ${organizationId} FOR UPDATE`;
  const organization = organizations[0];
  if (!organization) throw new Error("Workspace not found.");
  if (operation === "forms") {
    const { forms } = planLimits(organization.plan, organizationId);
    if (Number.isFinite(forms) && await tx.form.count({ where: { organizationId, status: { not: FormStatus.ARCHIVED } } }) >= forms) {
      const upgrade = billingConfigured(organizationId) && organization.plan === "FREE";
      throw new RequestError(upgrade ? "Free includes one form. Archive a form or upgrade in Settings to add another." : "Your form limit is reached. Archive a form before adding another.", 429);
    }
    return;
  }
  if (organization.plan === "FREE") {
    const liveForms = { organizationId, status: FormStatus.LIVE };
    const primary = await tx.form.findFirst({ where: liveForms, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select: { id: true } });
    if (primary?.id !== operation.submissionFormId && !await tx.form.findFirst({
      where: { ...liveForms, id: operation.submissionFormId, legacyFreeIntake: true },
      select: { id: true },
    })) {
      throw new RequestError("This form is unavailable. Please contact the website owner.", 403);
    }
  }
  const start = monthStart();
  const sameMonth = organization.usageMonth >= start;
  const count = sameMonth ? organization.monthlySubmissions : 0;
  await tx.organization.update({ where: { id: organizationId }, data: { usageMonth: start, monthlySubmissions: count + 1 } });
}

export async function stripeRequest<T>(path: string, params?: URLSearchParams, idempotencyKey?: string): Promise<T> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: params ? "POST" : "GET",
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}), ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
    body: params, signal: AbortSignal.timeout(8000), cache: "no-store",
  });
  if (!response.ok) throw new Error("Billing provider is unavailable. Please try again.");
  return response.json() as Promise<T>;
}

export function verifyStripeSignature(body: string, header: string, secret: string, now = Date.now()) {
  const parts = header.split(",").map(part => part.split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const expected = webhookSignature(body, timestamp, secret);
  return parts.some(([key, value]) => key === "v1" && Boolean(value) && safeEqual(value, expected));
}

export function checkoutParams(customer: string, organizationId: string) {
  return new URLSearchParams({ mode: "subscription", customer, "line_items[0][price]": process.env.STRIPE_PRO_PRICE_ID!, "line_items[0][quantity]": "1", "subscription_data[metadata][organizationId]": organizationId, client_reference_id: organizationId, success_url: `${appUrl()}/settings?billing=success`, cancel_url: `${appUrl()}/settings?billing=cancelled` });
}
