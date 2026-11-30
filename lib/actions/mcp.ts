"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { issueCode, unsealConsent } from "@/lib/mcp/grants";
import { authorizationCallback, manageForms } from "@/lib/mcp/oauth";
import { getCurrentContext } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { RequestError } from "@/lib/security";

export async function approveMcp(form: FormData) {
  const { membership, session, user } = await getCurrentContext();
  try {
    await rateLimit("mcp-consent", user.id, 30, 60);
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    redirect("/settings/mcp?error=rate");
  }
  const sealed = form.get("consent");
  const consent = typeof sealed === "string" ? unsealConsent(sealed) : null;
  if (!consent || consent.membershipId !== membership.id || consent.sessionVersion !== session.user.sessionVersion) {
    redirect("/settings/mcp?error=expired");
  }
  if (form.get("decision") !== "allow") {
    redirect(authorizationCallback(consent.redirectUri, consent.state, { error: "access_denied" }));
  }
  const canManage = form.get("access") === "manage" && manageForms(membership.role, Boolean(user.emailVerifiedAt));
  const code = await issueCode(consent, canManage);
  redirect(authorizationCallback(consent.redirectUri, consent.state, { code }));
}

export async function disconnectMcp(form: FormData) {
  const { membership, user } = await getCurrentContext();
  try {
    await rateLimit("mcp-disconnect", user.id, 30, 60);
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    redirect("/settings/mcp?error=rate");
  }
  const id = form.get("id");
  if (typeof id !== "string") return;
  await db.mcpConnection.deleteMany({ where: { id, membershipId: membership.id } });
  revalidatePath("/settings/mcp");
}
