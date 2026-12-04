"use server";
import { ConsentAction, ConsentPurpose, PrivacyRequestKind } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/lib/db";
import { getCurrentContext } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { hashIp } from "@/lib/keys";
import { RequestError, requestIp } from "@/lib/security";
import { legalVersion } from "@/lib/legal";
import { legalProfile } from "@/lib/legal-contact";
import { mailConfigured, mailJob, processDeliveries } from "@/lib/deliveries";
import { withdrawGoogleConsent } from "@/lib/google-sign-in";
import { erasureRequestSchema, grievanceSchema, nominationSchema, noticeAcceptanceSchema, requestDueAt, requestNotification } from "@/lib/privacy";
import type { PrivacyRequestKindName } from "@/lib/privacy";

export type PrivacyActionState = { error?: string; success?: string };

// Every action works on the signed-in user's own account, so any workspace role may use them.
async function privacyUser() {
  const { user } = await getCurrentContext();
  return user;
}

// Consent evidence: hashed IP and a truncated device hint, never raw values.
async function consentEvidence() {
  const requestHeaders = await headers();
  const ip = requestIp(requestHeaders);
  return {
    ipHash: ip === "unknown" ? null : hashIp(ip),
    userAgent: requestHeaders.get("user-agent")?.slice(0, 500) ?? null,
  };
}

// Notify the privacy-contact mailbox through the encrypted delivery queue. When the
// contact is not configured (development), the request still lands in the register.
async function queuePrivacyMail(tx: Prisma.TransactionClient, kind: PrivacyRequestKindName, userEmail: string, details: Record<string, unknown> = {}) {
  const profile = legalProfile();
  if (!profile || !mailConfigured()) return;
  const mail = requestNotification(kind, userEmail, details);
  await tx.outboundDelivery.create({ data: { ...mailJob(profile.email, mail.subject, mail.text) } });
}

// Section 5(2): existing users re-accept the current notice revision in the app.
export async function acceptNotices(_state: PrivacyActionState, formData: FormData): Promise<PrivacyActionState> {
  const user = await privacyUser();
  await rateLimit("privacy-notice", user.id, 10, 3600);
  const parsed = noticeAcceptanceSchema.safeParse({
    acceptedTerms: formData.get("acceptedTerms") === "on",
    accountConsent: formData.get("accountConsent") === "on",
    legalVersion: String(formData.get("legalVersion") ?? ""),
  });
  if (!parsed.success) return { error: "Review the Account Data Notice, tick both boxes, and try again. Reload the page if the notice has changed." };
  const evidence = await consentEvidence();
  const acceptedAt = new Date();
  try {
    await db.$transaction(async tx => {
      await tx.user.update({
        where: { id: user.id },
        data: { termsAcceptedAt: acceptedAt, termsVersion: legalVersion, accountConsentAt: acceptedAt, accountNoticeVersion: legalVersion },
      });
      await tx.consentRecord.createMany({ data: [
        { userId: user.id, purpose: ConsentPurpose.TERMS, action: ConsentAction.GRANT, noticeVersion: legalVersion, channel: "settings", ...evidence },
        { userId: user.id, purpose: ConsentPurpose.ACCOUNT, action: ConsentAction.GRANT, noticeVersion: legalVersion, channel: "settings", ...evidence },
      ] });
    });
  }
  catch (error) { if (error instanceof RequestError) return { error: error.message }; throw error; }
  revalidatePath("/settings/privacy");
  revalidatePath("/settings");
  return { success: "Recorded your acceptance of the current notice." };
}

// Section 6(4): withdrawal is one action in the same place consent was given. Account
// data is required to operate the account, so withdrawal opens the closure path.
export async function withdrawAccountConsent(_state: PrivacyActionState, formData: FormData): Promise<PrivacyActionState> {
  const user = await privacyUser();
  await rateLimit("privacy-withdraw", user.id, 5, 3600);
  if (formData.get("confirm") !== "on") return { error: "Tick the box to confirm the withdrawal." };
  const evidence = await consentEvidence();
  try {
    await db.$transaction(async tx => {
      await tx.consentRecord.create({ data: { userId: user.id, purpose: ConsentPurpose.ACCOUNT, action: ConsentAction.WITHDRAW, noticeVersion: legalVersion, channel: "settings", ...evidence } });
      await tx.user.update({ where: { id: user.id }, data: { accountConsentAt: null } });
      await withdrawGoogleConsent(tx, user.id);
      await tx.privacyRequest.create({ data: { userId: user.id, kind: PrivacyRequestKind.WITHDRAWAL, dueAt: requestDueAt("WITHDRAWAL"), details: { source: "in-app withdrawal" } } });
      await queuePrivacyMail(tx, "WITHDRAWAL", user.email, {});
    });
    if (mailConfigured()) after(async () => { await processDeliveries(); });
  }
  catch (error) { if (error instanceof RequestError) return { error: error.message }; throw error; }
  revalidatePath("/settings/privacy");
  revalidatePath("/settings");
  return { success: "Consent withdrawn. The privacy contact will email you at your account address to arrange account closure. You keep access until then, and withdrawal does not undo earlier processing." };
}

// Section 12 erasure: the register entry is confirmed by email before any deletion.
export async function requestAccountErasure(_state: PrivacyActionState, formData: FormData): Promise<PrivacyActionState> {
  const user = await privacyUser();
  await rateLimit("privacy-erasure", user.id, 3, 3600);
  const parsed = erasureRequestSchema.safeParse({ note: String(formData.get("note") ?? "") });
  if (!parsed.success) return { error: "Keep the note under 2,000 characters." };
  try {
    await db.$transaction(async tx => {
      await tx.privacyRequest.create({ data: { userId: user.id, kind: PrivacyRequestKind.ERASURE, dueAt: requestDueAt("ERASURE"), details: { note: parsed.data.note } } });
      await queuePrivacyMail(tx, "ERASURE", user.email, { note: parsed.data.note });
    });
    if (mailConfigured()) after(async () => { await processDeliveries(); });
  }
  catch (error) { if (error instanceof RequestError) return { error: error.message }; throw error; }
  revalidatePath("/settings/privacy");
  return { success: "Erasure request filed. The privacy contact will email you to verify your identity and confirm what will be deleted and what narrow legal records must be kept." };
}

// Section 12 correction for the account profile.
export async function updateProfileName(_state: PrivacyActionState, formData: FormData): Promise<PrivacyActionState> {
  const user = await privacyUser();
  await rateLimit("profile-name", user.id, 20, 3600);
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) return { error: "Use between 2 and 80 characters for your name." };
  try { await db.user.update({ where: { id: user.id }, data: { name } }); }
  catch (error) { if (error instanceof RequestError) return { error: error.message }; throw error; }
  revalidatePath("/settings/privacy");
  revalidatePath("/settings");
  return { success: "Name updated. Your teammates see the new name in the workspace." };
}

// Section 14 nomination: stored now, verified with the user before anyone may act on it.
export async function saveNominee(_state: PrivacyActionState, formData: FormData): Promise<PrivacyActionState> {
  const user = await privacyUser();
  await rateLimit("privacy-nominee", user.id, 5, 3600);
  const parsed = nominationSchema.safeParse({
    nomineeName: String(formData.get("nomineeName") ?? ""),
    nomineeEmail: String(formData.get("nomineeEmail") ?? ""),
    nomineeRelationship: String(formData.get("nomineeRelationship") ?? ""),
  });
  if (!parsed.success) return { error: "Enter the nominee's name, a valid email, and your relationship (for example “spouse”)." };
  try {
    await db.$transaction(async tx => {
      await tx.user.update({ where: { id: user.id }, data: { nomineeName: parsed.data.nomineeName, nomineeEmail: parsed.data.nomineeEmail, nomineeRelationship: parsed.data.nomineeRelationship, nominatedAt: new Date() } });
      await tx.privacyRequest.create({ data: { userId: user.id, kind: PrivacyRequestKind.NOMINATION, dueAt: requestDueAt("NOMINATION"), details: { nomineeName: parsed.data.nomineeName, nomineeEmail: parsed.data.nomineeEmail, nomineeRelationship: parsed.data.nomineeRelationship } } });
      await queuePrivacyMail(tx, "NOMINATION", user.email, { note: `${parsed.data.nomineeName} <${parsed.data.nomineeEmail}>, ${parsed.data.nomineeRelationship}` });
    });
    if (mailConfigured()) after(async () => { await processDeliveries(); });
  }
  catch (error) { if (error instanceof RequestError) return { error: error.message }; throw error; }
  revalidatePath("/settings/privacy");
  return { success: "Nominee saved. Before your nominee can exercise your rights, we verify the nomination with you." };
}

// Section 13 / Rule 14 grievance: trackable in-app, with the published 90-day period.
export async function fileGrievance(_state: PrivacyActionState, formData: FormData): Promise<PrivacyActionState> {
  const user = await privacyUser();
  await rateLimit("privacy-grievance", user.id, 5, 3600);
  const parsed = grievanceSchema.safeParse({ message: String(formData.get("message") ?? "") });
  if (!parsed.success) return { error: "Describe the grievance in 20–5,000 characters." };
  try {
    await db.$transaction(async tx => {
      await tx.privacyRequest.create({ data: { userId: user.id, kind: PrivacyRequestKind.GRIEVANCE, dueAt: requestDueAt("GRIEVANCE"), details: { message: parsed.data.message } } });
      await queuePrivacyMail(tx, "GRIEVANCE", user.email, { message: parsed.data.message });
    });
    if (mailConfigured()) after(async () => { await processDeliveries(); });
  }
  catch (error) { if (error instanceof RequestError) return { error: error.message }; throw error; }
  revalidatePath("/settings/privacy");
  return { success: "Grievance filed. We respond within 90 days and confirm by email. If it is not resolved, you can complain to the Data Protection Board." };
}
