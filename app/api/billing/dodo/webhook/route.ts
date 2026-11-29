import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { dodoConfigured, dodoWebhookConfigured, lockWorkspaceBilling } from "@/lib/billing";
import { dodoClient, dodoSubscriptionUpdate } from "@/lib/dodo-billing";
import { readText, RequestError } from "@/lib/security";

export async function POST(request: Request) {
  if (!dodoWebhookConfigured()) return NextResponse.json({ error: "Billing is unavailable." }, { status: 503 });
  let raw: string;
  try { raw = await readText(request, 256 * 1024); } catch (error) {
    if (error instanceof RequestError) return NextResponse.json({ error: error.message }, { status: error.status });
    throw error;
  }
  const id = request.headers.get("webhook-id") ?? "";
  const client = dodoClient();
  let event;
  try {
    event = client.webhooks.unwrap(raw, { headers: {
      "webhook-id": id,
      "webhook-signature": request.headers.get("webhook-signature") ?? "",
      "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
    } });
  } catch { return NextResponse.json({ error: "Invalid signature." }, { status: 400 }); }
  if (!id) return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  if (await db.dodoEvent.findUnique({ where: { id }, select: { id: true } })) {
    return NextResponse.json({ received: true });
  }

  let subscriptionId: string;
  let organizationId: string;
  let payment: Awaited<ReturnType<typeof client.payments.retrieve>> | undefined;
  if (event.type === "payment.succeeded") {
    payment = await client.payments.retrieve(event.data.payment_id);
    const linked = payment.subscription_id ?? (payment.subscription_ids?.length === 1 ? payment.subscription_ids[0] : undefined);
    if (payment.status !== "succeeded" || payment.is_multi_subscription || !payment.checkout_session_id ||
        !linked || typeof payment.metadata.organizationId !== "string") return NextResponse.json({ received: true });
    subscriptionId = linked;
    organizationId = payment.metadata.organizationId;
  } else if (event.type.startsWith("subscription.")) {
    const payload = z.object({ subscription_id: z.string() }).safeParse(event.data);
    if (!payload.success) return NextResponse.json({ received: true });
    subscriptionId = payload.data.subscription_id;
    const associated = await db.organization.findUnique({ where: { dodoSubscriptionId: subscriptionId }, select: { id: true } });
    if (!associated) return NextResponse.json({ received: true });
    organizationId = associated.id;
  } else return NextResponse.json({ received: true });

  if (!dodoConfigured(organizationId)) return NextResponse.json({ received: true });

  await db.$transaction(async tx => {
    await lockWorkspaceBilling(tx, organizationId);
    if (await tx.dodoEvent.findUnique({ where: { id } })) return;
    const current = await tx.organization.findUnique({ where: { id: organizationId } });
    if (!current) return;
    const subscription = await client.subscriptions.retrieve(subscriptionId);
    if (payment && (payment.checkout_session_id !== current.dodoCheckoutId || payment.customer.customer_id !== subscription.customer.customer_id)) {
      await tx.dodoEvent.create({ data: { id } });
      return;
    }
    const update = dodoSubscriptionUpdate(current, subscription, process.env.DODO_PRO_PRODUCT_ID, payment?.metadata);
    if (update) {
      await tx.organization.update({ where: { id: current.id }, data: {
        dodoCustomerId: subscription.customer.customer_id,
        dodoSubscriptionId: subscription.subscription_id,
        subscriptionStatus: subscription.status,
        plan: update.plan,
        ...(update.clearCheckout ? { dodoCheckoutId: null, dodoCheckoutUrl: null, dodoCheckoutToken: null, dodoCheckoutCreatedAt: null } : {}),
      } });
    }
    await tx.dodoEvent.create({ data: { id } });
  }, { timeout: 20_000 });
  return NextResponse.json({ received: true });
}
