import DodoPayments from "dodopayments";
import type { Organization } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { appUrl } from "./security.ts";
import { RequestError } from "./request-error.ts";

export function dodoClient() {
  return new DodoPayments({
    bearerToken: process.env.DODO_PAYMENTS_API_KEY,
    webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY,
    environment: process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode" ? "live_mode" : "test_mode",
    timeout: 8000,
    maxRetries: 0,
  });
}

export function dodoActive(status: string) {
  return status === "active" || status === "past_due";
}

export function dodoTerminal(status: string | null) {
  return status === "cancelled" || status === "expired" || status === "failed";
}

export function dodoSubscriptionUpdate(
  current: Pick<Organization, "id" | "dodoCustomerId" | "dodoSubscriptionId" | "stripeSubscriptionId" | "dodoCheckoutToken" | "subscriptionStatus">,
  subscription: { subscription_id: string; customer: { customer_id: string }; product_id: string; status: string },
  productId: string | undefined,
  checkoutMetadata?: Record<string, string | number | boolean>,
) {
  const sameSubscription = current.dodoSubscriptionId === subscription.subscription_id;
  const pendingSubscription = checkoutMetadata?.organizationId === current.id && subscription.product_id === productId &&
    Boolean(current.dodoCheckoutToken && checkoutMetadata.checkoutToken === current.dodoCheckoutToken) &&
    (!current.dodoSubscriptionId || dodoTerminal(current.subscriptionStatus));
  if ((current.dodoCustomerId && current.dodoCustomerId !== subscription.customer.customer_id) || current.stripeSubscriptionId || (!sameSubscription && !pendingSubscription)) return null;
  return {
    plan: dodoActive(subscription.status) && subscription.product_id === productId ? "PRO" as const : "FREE" as const,
    clearCheckout: (pendingSubscription || (sameSubscription && current.subscriptionStatus === "pending")) && subscription.status !== "pending",
  };
}

export function dodoUrl(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && (parsed.hostname === "dodopayments.com" || parsed.hostname.endsWith(".dodopayments.com"));
  } catch { return false; }
}

export async function dodoCheckout(organization: Organization, email: string) {
  const client = dodoClient();
  if (organization.dodoCheckoutId && organization.dodoCheckoutUrl && organization.dodoCheckoutCreatedAt) {
    const { payment_id: paymentId, payment_status: status } = await client.checkoutSessions.retrieve(organization.dodoCheckoutId);
    const checkoutAge = Date.now() - organization.dodoCheckoutCreatedAt.getTime();
    const sessionDuration = 24 * 60 * 60 * 1000;
    if (status !== "failed" && status !== "cancelled") {
      if (paymentId || status) {
        throw new RequestError("Your payment is being confirmed. Finish it in the original checkout tab or check Settings again shortly.", 409);
      }
      if (checkoutAge < sessionDuration) return { url: organization.dodoCheckoutUrl, checkout: null };
      // Allow the provider's session to expire before opening another checkout.
      if (checkoutAge < sessionDuration + 60 * 60 * 1000) {
        throw new RequestError("Your previous checkout has expired. Wait an hour before starting another checkout.", 409);
      }
    }
  }
  const productId = process.env.DODO_PRO_PRODUCT_ID!;
  const { price } = await client.products.retrieve(productId);
  if (price.type !== "recurring_price" || price.currency !== "USD" || price.price !== 1_000 ||
      price.payment_frequency_interval !== "Month" || price.payment_frequency_count !== 1 || (price.trial_period_days ?? 0) > 0) {
    throw new RequestError("The Pro price is unavailable. Contact support before upgrading.", 503);
  }
  const token = randomUUID();
  const session = await client.checkoutSessions.create({
    product_cart: [{ product_id: productId, quantity: 1 }],
    customer: organization.dodoCustomerId ? { customer_id: organization.dodoCustomerId } : { email, name: organization.name },
    feature_flags: { always_create_new_customer: !organization.dodoCustomerId },
    metadata: { organizationId: organization.id, checkoutToken: token },
    return_url: `${appUrl()}/settings?billing=confirming#subscription`,
    cancel_url: `${appUrl()}/settings#subscription`,
  });
  if (!session.checkout_url || !dodoUrl(session.checkout_url)) {
    throw new RequestError("Could not open billing. Please try again.", 503);
  }
  return { url: session.checkout_url, checkout: { dodoCheckoutId: session.session_id, dodoCheckoutUrl: session.checkout_url, dodoCheckoutToken: token, dodoCheckoutCreatedAt: new Date() } };
}
