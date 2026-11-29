"use server";
import { Role, type Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { billingConfigured, checkoutParams, dodoConfigured, lockWorkspaceBilling, stripeConfigured, stripeRequest } from "@/lib/billing";
import { dodoCheckout, dodoClient, dodoTerminal, dodoUrl } from "@/lib/dodo-billing";
import { appUrl } from "@/lib/security";
import { RequestError } from "@/lib/request-error";
import { rateLimit } from "@/lib/rate-limit";

async function verifyBillingOwner(tx: Prisma.TransactionClient, organizationId: string, userId: string) {
  const owner = await tx.organizationMember.findFirst({
    where: { organizationId, userId, role: Role.OWNER },
    select: { userId: true },
  });
  if (!owner) throw new RequestError("Only the current owner can manage billing.", 403);
}

export async function openBilling(_state: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const { organization, user } = await requireRole(Role.OWNER);
  if (!billingConfigured(organization.id)) return { error: "Subscription billing is unavailable. Contact the administrator." };
  if (!user.emailVerifiedAt) return { error: "Verify your email before opening billing." };
  let url;
  try {
    await rateLimit("billing-owner", user.id, 10, 3600);
    if (formData.get("workspaceId") !== organization.id) {
      return { error: "Your active workspace changed. Refresh Settings before opening billing." };
    }
    url = await db.$transaction(async tx => {
      await lockWorkspaceBilling(tx, organization.id);
      const current = await tx.organization.findUniqueOrThrow({ where: { id: organization.id } });
      await verifyBillingOwner(tx, organization.id, user.id);
      if (current.stripeSubscriptionId && !stripeConfigured()) throw new RequestError("Your existing subscription is managed through Stripe. Contact support to manage it.", 409);
      if ((current.dodoSubscriptionId || current.dodoCheckoutId) && !dodoConfigured(organization.id)) {
        throw new RequestError("Your Dodo billing account is unavailable. Contact support for help.", 503);
      }
      if (dodoConfigured(organization.id) && !current.stripeSubscriptionId) {
        if (current.stripeCheckoutId) {
          if (!stripeConfigured()) throw new RequestError("Your previous checkout must be resolved before starting a new one. Contact support.", 409);
          const previous = await stripeRequest<{ status: string; subscription: string | null }>(`checkout/sessions/${encodeURIComponent(current.stripeCheckoutId)}`);
          if (previous.status === "complete" && previous.subscription && current.stripeCustomerId) {
            const subscription = await stripeRequest<{ customer: string; status: string }>(`subscriptions/${encodeURIComponent(previous.subscription)}`);
            if (subscription.customer !== current.stripeCustomerId || !["canceled", "incomplete_expired"].includes(subscription.status)) {
              throw new RequestError("Your existing Stripe subscription must finish before starting a new one.", 409);
            }
          } else if (previous.status !== "expired") {
            throw new RequestError("Your previous checkout must finish or expire before starting a new one.", 409);
          }
        }
        let result;
        if (current.dodoSubscriptionId && !dodoTerminal(current.subscriptionStatus)) {
          if (!current.dodoCustomerId) throw new RequestError("Could not find your billing account. Contact support.", 409);
          const portal = await dodoClient().customers.customerPortal.create(current.dodoCustomerId, { return_url: `${appUrl()}/settings#subscription` });
          result = { url: portal.link, checkout: null };
        } else {
          result = await dodoCheckout(current, user.email);
        }
        await tx.$queryRaw`SELECT id FROM "Organization" WHERE id = ${organization.id} FOR UPDATE`;
        await verifyBillingOwner(tx, organization.id, user.id);
        if (result.checkout) await tx.organization.update({ where: { id: current.id }, data: result.checkout });
        return result.url;
      }
      if (!stripeConfigured()) throw new RequestError("Subscription billing is unavailable. Contact the administrator.", 409);
      await tx.$queryRaw`SELECT id FROM "Organization" WHERE id = ${organization.id} FOR UPDATE`;
      await verifyBillingOwner(tx, organization.id, user.id);
      let customer = current.stripeCustomerId;
      if (!customer) {
        const created = await stripeRequest<{ id: string }>("customers", new URLSearchParams({ email: user.email, name: current.name, "metadata[organizationId]": current.id }), `customer-${current.id}`);
        customer = created.id;
        await tx.organization.update({ where: { id: current.id }, data: { stripeCustomerId: customer } });
      }
      if (formData.get("portal") === "on" || current.stripeSubscriptionId) {
        return (await stripeRequest<{ url: string }>("billing_portal/sessions", new URLSearchParams({ customer, return_url: `${appUrl()}/settings` }))).url;
      }
      if (current.stripeCheckoutId) {
        const existing = await stripeRequest<{ status: string; url: string | null }>(`checkout/sessions/${encodeURIComponent(current.stripeCheckoutId)}`);
        if (existing.status === "open" && existing.url) return existing.url;
      }
      const checkout = await stripeRequest<{ id: string; url: string }>("checkout/sessions", checkoutParams(customer, current.id), `checkout-${current.id}-${current.stripeCheckoutId ?? "first"}`);
      await tx.organization.update({ where: { id: current.id }, data: { stripeCheckoutId: checkout.id } });
      return checkout.url;
    }, { timeout: 30_000 });
  } catch (error) {
    if (error instanceof RequestError) return { error: error.message };
    console.error("Unable to open billing", { name: error instanceof Error ? error.name : "Unknown error" });
    return { error: "Could not open billing. Please try again." };
  }
  if (!url || (!dodoUrl(url) && !["https://checkout.stripe.com", "https://billing.stripe.com"].includes(new URL(url).origin))) return { error: "Could not open billing." };
  redirect(url);
}
