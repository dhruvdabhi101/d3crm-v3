import { Page } from "@/components/page";
import { PrivacyPanel } from "@/components/privacy-panel";
import { db } from "@/lib/db";
import { GRIEVANCE_PERIOD_DAYS, accountWithdrawn, consentState, needsRenotice } from "@/lib/privacy";
import { getCurrentContext } from "@/lib/permissions";
import { legalUpdated, legalVersion } from "@/lib/legal";

export const metadata = { title: "Privacy" };

export default async function PrivacySettingsPage() {
  const { user } = await getCurrentContext();
  const [account, records, requests] = await Promise.all([
    db.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, email: true, termsAcceptedAt: true, termsVersion: true, accountConsentAt: true, accountNoticeVersion: true, nomineeName: true, nomineeEmail: true, nomineeRelationship: true, nominatedAt: true },
    }),
    db.consentRecord.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, select: { purpose: true, action: true, noticeVersion: true, createdAt: true } }),
    db.privacyRequest.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  if (!account) return null;
  const state = consentState(account);
  const withdrawn = accountWithdrawn(records);
  // Only while it is the last word: consent granted again since then stands.
  const lastAccountWithdraw = withdrawn ? records.filter(record => record.purpose === "ACCOUNT" && record.action === "WITHDRAW").at(-1) : undefined;
  return (
    <Page title="Privacy" back={{ href: "/settings", label: "Settings" }} layout="narrow">
      <PrivacyPanel
        renotice={needsRenotice(state, withdrawn)}
        legalVersion={legalVersion}
        legalUpdated={legalUpdated}
        consent={{
          termsAcceptedAt: account.termsAcceptedAt?.toISOString() ?? null,
          termsVersion: account.termsVersion,
          accountGrantedAt: account.accountConsentAt?.toISOString() ?? null,
          accountVersion: account.accountNoticeVersion,
          accountWithdrawnAt: lastAccountWithdraw?.createdAt.toISOString() ?? null,
        }}
        profile={{ name: account.name }}
        nominee={{
          name: account.nomineeName,
          email: account.nomineeEmail,
          relationship: account.nomineeRelationship,
          nominatedAt: account.nominatedAt?.toISOString() ?? null,
        }}
        requests={requests.map(request => ({
          id: request.id,
          kind: request.kind,
          status: request.status,
          createdAt: request.createdAt.toISOString(),
          dueAt: request.dueAt.toISOString(),
        }))}
        grievancePeriodDays={GRIEVANCE_PERIOD_DAYS}
      />
    </Page>
  );
}
