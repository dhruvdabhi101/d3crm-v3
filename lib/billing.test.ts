import assert from "node:assert/strict";
import { test } from "node:test";
import type { Prisma } from "@prisma/client";
import { checkQuota, monthStart, planLimits, usageSummary } from "./billing.ts";
import { dodoSubscriptionUpdate } from "./dodo-billing.ts";

test("Dodo Free accepts 100 enquiries per UTC month, Pro is unlimited, and forms are uncapped", async () => {
  const original = { ...process.env };
  try {
    Object.assign(process.env, { BILLING_ENABLED: "true", DODO_PAYMENTS_API_KEY: "test", DODO_PAYMENTS_WEBHOOK_KEY: "test", DODO_PRO_PRODUCT_ID: "product" });
    assert.deepEqual(planLimits("FREE"), { forms: Infinity, submissions: 100 });
    assert.deepEqual(planLimits("PRO"), { forms: Infinity, submissions: Infinity });
    let count = 99;
    let usageMonth = monthStart();
    let plan: "FREE" | "PRO" = "FREE";
    const tx = {
      $queryRaw: async () => [{ id: "workspace", plan, usageMonth, monthlySubmissions: count }],
      organization: { update: async ({ data }: { data: { monthlySubmissions: number; usageMonth: Date } }) => { count = data.monthlySubmissions; usageMonth = data.usageMonth; } },
    } as unknown as Prisma.TransactionClient;
    await checkQuota(tx, "workspace", "forms");
    await checkQuota(tx, "workspace", "submissions");
    assert.equal(count, 100);
    await assert.rejects(() => checkQuota(tx, "workspace", "submissions"), { status: 429 });
    plan = "PRO";
    await checkQuota(tx, "workspace", "submissions");
    assert.equal(count, 101);
    plan = "FREE";
    usageMonth = new Date("2020-01-01T00:00:00Z");
    assert.equal(usageSummary({ plan, usageMonth, monthlySubmissions: count }).count, 0);
    await checkQuota(tx, "workspace", "submissions");
    assert.equal(count, 1);
  } finally { process.env = original; }
});

test("Dodo binds only the current checkout to its workspace and reconciles the current product and status", () => {
  const workspace = { id: "workspace", dodoCustomerId: null, dodoSubscriptionId: null, stripeSubscriptionId: null, dodoCheckoutToken: "new", subscriptionStatus: null };
  const subscription = { subscription_id: "sub", customer: { customer_id: "customer" }, product_id: "pro", status: "active" };
  const checkout = { organizationId: "workspace", checkoutToken: "new" };
  assert.equal(dodoSubscriptionUpdate(workspace, subscription, "pro"), null);
  assert.deepEqual(dodoSubscriptionUpdate(workspace, subscription, "pro", checkout), { plan: "PRO", clearCheckout: true });
  assert.equal(dodoSubscriptionUpdate(workspace, subscription, "pro", { ...checkout, checkoutToken: "old" }), null);
  assert.equal(dodoSubscriptionUpdate(workspace, subscription, "pro", { ...checkout, organizationId: "other" }), null);
  assert.equal(dodoSubscriptionUpdate({ ...workspace, stripeSubscriptionId: "stripe" }, subscription, "pro", checkout), null);
  assert.equal(dodoSubscriptionUpdate({ ...workspace, dodoCustomerId: "other" }, subscription, "pro", checkout), null);
  assert.equal(dodoSubscriptionUpdate(workspace, { ...subscription, product_id: "other" }, "pro", checkout), null);
  const bound = { ...workspace, dodoCustomerId: "customer", dodoSubscriptionId: "sub", dodoCheckoutToken: null, subscriptionStatus: "active" };
  assert.equal(dodoSubscriptionUpdate(bound, { ...subscription, status: "cancelled" }, "pro")?.plan, "FREE");
  assert.equal(dodoSubscriptionUpdate(bound, { ...subscription, product_id: "other" }, "pro")?.plan, "FREE");
  assert.equal(dodoSubscriptionUpdate(bound, { ...subscription, status: "past_due" }, "pro")?.plan, "PRO");
  assert.deepEqual(dodoSubscriptionUpdate(workspace, { ...subscription, status: "pending" }, "pro", checkout), { plan: "FREE", clearCheckout: false });
});

test("Dodo reopens a pending checkout and blocks a second while payment is processing", async () => {
  const { dodoCheckout } = await import("./dodo-billing.ts");
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.DODO_PAYMENTS_API_KEY;
  let status: string | null = null;
  let requests = 0;
  process.env.DODO_PAYMENTS_API_KEY = "test";
  globalThis.fetch = async () => {
    requests++;
    return Response.json({ id: "session", created_at: new Date().toISOString(), payment_status: status });
  };
  const organization = {
    id: "workspace", name: "Workspace", dodoCustomerId: null,
    dodoCheckoutId: "session", dodoCheckoutUrl: "https://test.checkout.dodopayments.com/session/session",
    dodoCheckoutCreatedAt: new Date(),
  } as unknown as import("@prisma/client").Organization;
  try {
    assert.deepEqual(await dodoCheckout(organization, "owner@example.com"), { url: organization.dodoCheckoutUrl, checkout: null });
    status = "processing";
    await assert.rejects(() => dodoCheckout(organization, "owner@example.com"), /being confirmed/);
    status = "requires_customer_action";
    await assert.rejects(() => dodoCheckout(organization, "owner@example.com"), /original checkout tab/);
    status = null;
    organization.dodoCheckoutCreatedAt = new Date(Date.now() - 24.5 * 60 * 60 * 1000);
    await assert.rejects(() => dodoCheckout(organization, "owner@example.com"), /previous checkout has expired/);
    assert.equal(requests, 4);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.DODO_PAYMENTS_API_KEY;
    else process.env.DODO_PAYMENTS_API_KEY = originalKey;
  }
});
