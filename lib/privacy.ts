// DPDP compliance helpers for the account data d3CRM controls as Data Fiduciary
// (signup, login, billing, support). Pure functions only: no React, no database.
// Server actions live in lib/actions/privacy.ts; the cron retention windows are
// enforced in app/api/jobs/deliveries/route.ts.
import { z } from "zod";
import { legalVersion } from "./legal.ts";

// DPDP Rule 14: the published grievance period must be 90 days or shorter.
export const GRIEVANCE_PERIOD_DAYS = 90;

export const PRIVACY_REQUEST_KINDS = ["ACCESS", "CORRECTION", "ERASURE", "WITHDRAWAL", "NOMINATION", "GRIEVANCE"] as const;
export type PrivacyRequestKindName = (typeof PRIVACY_REQUEST_KINDS)[number];

const REQUEST_RESPONSE_DAYS: Record<PrivacyRequestKindName, number> = {
  ACCESS: 30,
  CORRECTION: 30,
  ERASURE: 30,
  WITHDRAWAL: 30,
  NOMINATION: 30,
  GRIEVANCE: GRIEVANCE_PERIOD_DAYS,
};

export function requestDueAt(kind: PrivacyRequestKindName, from: Date = new Date()) {
  return new Date(from.getTime() + REQUEST_RESPONSE_DAYS[kind] * 86400_000);
}

// Retention windows the cron job enforces. Failed delivery payloads can hold
// full enquiry content, so they are redacted after a short debugging window and
// the rows are removed later. Resolved privacy requests are kept for a year as
// evidence, then deleted.
export const RETENTION_DAYS = {
  failedDeliveryPayload: 7,
  failedDeliveryRow: 90,
  resolvedRequest: 365,
} as const;

export function retentionCutoff(days: number, from: Date = new Date()) {
  return new Date(from.getTime() - days * 86400_000);
}

export type ConsentSnapshot = {
  termsAcceptedAt: Date | null;
  termsVersion: string | null;
  accountConsentAt: Date | null;
  accountNoticeVersion: string | null;
};

export type ConsentState = {
  terms: { granted: boolean; current: boolean };
  account: { granted: boolean; current: boolean };
};

// "Current" means granted against the notice revision the app is publishing right now.
export function consentState(user: ConsentSnapshot, version: string = legalVersion): ConsentState {
  return {
    terms: {
      granted: Boolean(user.termsAcceptedAt && user.termsVersion),
      current: user.termsVersion === version,
    },
    account: {
      granted: Boolean(user.accountConsentAt && user.accountNoticeVersion),
      current: Boolean(user.accountConsentAt) && user.accountNoticeVersion === version,
    },
  };
}

export type ConsentRecordLite = { purpose: string; action: string; createdAt: Date };

// The latest ACCOUNT ledger row decides withdrawal: a WITHDRAW after the last
// GRANT stays in force until the user grants consent again.
export function accountWithdrawn(records: ConsentRecordLite[]) {
  const latest = records.filter(record => record.purpose === "ACCOUNT").at(-1);
  return latest?.action === "WITHDRAW";
}

// Section 5(2): existing users must see the current notice when it materially
// changes. A user who withdrew account consent is on the closure path, not the
// re-consent path, so they are not nagged to accept again.
export function needsRenotice(state: ConsentState, withdrawn: boolean) {
  if (!state.terms.granted || !state.terms.current) return true;
  if (withdrawn) return false;
  return !state.account.granted || !state.account.current;
}

export const noticeAcceptanceSchema = z.object({
  acceptedTerms: z.literal(true),
  accountConsent: z.literal(true),
  legalVersion: z.literal(legalVersion),
});

export const nominationSchema = z.object({
  nomineeName: z.string().trim().min(2).max(80),
  nomineeEmail: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  nomineeRelationship: z.string().trim().min(2).max(80),
});

export const grievanceSchema = z.object({
  message: z.string().trim().min(20).max(5000),
});

export const erasureRequestSchema = z.object({
  note: z.string().trim().max(2000),
});

export function requestNotification(kind: PrivacyRequestKindName, userEmail: string, details: Record<string, unknown> = {}) {
  const subject = `Privacy request (${kind.toLowerCase()}) from ${userEmail}`;
  const lines = [
    `A ${kind.toLowerCase()} request was filed from a signed-in d3CRM account.`,
    `Account: ${userEmail}`,
    typeof details.note === "string" && details.note ? `Note: ${details.note}` : null,
    typeof details.message === "string" && details.message ? `Message: ${details.message}` : null,
    "",
    "Handle it within the published period:",
    "  node --env-file=.env scripts/privacy-requests.ts            # list open requests and due dates",
    "  node --env-file=.env scripts/privacy-requests.ts --resolve ID # close one after replying",
    "",
    "Handling steps: docs/dpdp-compliance.md",
  ].filter(line => line !== null) as string[];
  return { subject, text: lines.join("\n") + "\n" };
}
