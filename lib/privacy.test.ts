import assert from "node:assert/strict";
import test from "node:test";
import { accountWithdrawn, consentState, needsRenotice, requestDueAt, requestNotification, RETENTION_DAYS, retentionCutoff } from "./privacy.ts";
import { legalVersion } from "./legal.ts";

test("grievances are due in 90 days, other requests in 30", () => {
  const from = new Date("2026-11-29T00:00:00Z");
  assert.equal(requestDueAt("GRIEVANCE", from).toISOString(), "2027-02-27T00:00:00.000Z");
  assert.equal(requestDueAt("ERASURE", from).toISOString(), "2026-12-29T00:00:00.000Z");
  assert.equal(requestDueAt("WITHDRAWAL", from).toISOString(), "2026-12-29T00:00:00.000Z");
});

test("retention cutoffs count back whole days", () => {
  const from = new Date("2026-11-29T12:00:00Z");
  assert.equal(retentionCutoff(RETENTION_DAYS.failedDeliveryPayload, from).toISOString(), "2026-11-22T12:00:00.000Z");
  assert.equal(retentionCutoff(RETENTION_DAYS.resolvedRequest, from).toISOString(), "2025-11-29T12:00:00.000Z");
});

test("consent state reports granted and current separately", () => {
  const current = consentState({ termsAcceptedAt: new Date(), termsVersion: legalVersion, accountConsentAt: new Date(), accountNoticeVersion: legalVersion });
  assert.equal(current.terms.granted && current.terms.current, true);
  assert.equal(current.account.granted && current.account.current, true);

  const legacy = consentState({ termsAcceptedAt: null, termsVersion: null, accountConsentAt: null, accountNoticeVersion: null });
  assert.equal(legacy.terms.granted, false);
  assert.equal(legacy.account.current, false);

  const stale = consentState({ termsAcceptedAt: new Date(), termsVersion: "2026-10-08", accountConsentAt: new Date(), accountNoticeVersion: "2026-10-08" });
  assert.equal(stale.terms.granted, true);
  assert.equal(stale.terms.current, false);
});

test("users need a re-notice until they accept the current revision, unless they withdrew", () => {
  const fresh = consentState({ termsAcceptedAt: new Date(), termsVersion: legalVersion, accountConsentAt: new Date(), accountNoticeVersion: legalVersion });
  const stale = consentState({ termsAcceptedAt: new Date(), termsVersion: "2026-10-08", accountConsentAt: new Date(), accountNoticeVersion: "2026-10-08" });
  assert.equal(needsRenotice(fresh, false), false);
  assert.equal(needsRenotice(stale, false), true);
  // A withdrawal leaves account consent ungranted, but that is a closure path, not a re-consent gap.
  const withdrawn = consentState({ termsAcceptedAt: new Date(), termsVersion: legalVersion, accountConsentAt: null, accountNoticeVersion: legalVersion });
  assert.equal(needsRenotice(withdrawn, true), false);
  assert.equal(needsRenotice(withdrawn, false), true);
});

test("withdrawal is decided by the latest ACCOUNT ledger row", () => {
  const day = (n: number) => new Date(2026, 0, n);
  const grantedThenWithdrawn = [
    { purpose: "ACCOUNT", action: "GRANT", createdAt: day(1) },
    { purpose: "ACCOUNT", action: "WITHDRAW", createdAt: day(2) },
  ];
  assert.equal(accountWithdrawn(grantedThenWithdrawn), true);
  const reGranted = [...grantedThenWithdrawn, { purpose: "ACCOUNT", action: "GRANT", createdAt: day(3) }];
  assert.equal(accountWithdrawn(reGranted), false);
  assert.equal(accountWithdrawn([{ purpose: "TERMS", action: "GRANT", createdAt: day(1) }]), false);
  assert.equal(accountWithdrawn([]), false);
});

test("request notifications name the account and the register commands", () => {
  const mail = requestNotification("GRIEVANCE", "owner@example.test", { message: "Please look into this." });
  assert.match(mail.subject, /grievance.*owner@example\.test/);
  assert.match(mail.text, /owner@example\.test/);
  assert.match(mail.text, /Message: Please look into this\./);
  assert.match(mail.text, /privacy-requests\.ts/);
  const withoutDetails = requestNotification("ERASURE", "owner@example.test");
  assert.equal(/Note:/.test(withoutDetails.text), false);
});
