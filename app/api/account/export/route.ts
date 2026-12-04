import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getCurrentContext } from "@/lib/permissions";
import { RequestError } from "@/lib/security";
import { legalProfile } from "@/lib/legal-contact";

// DPDP Section 11 access: a self-service summary of the account data d3CRM holds,
// the processing activities, and the fiduciaries and processors it was shared with.
export async function GET() {
  try {
    const { user } = await getCurrentContext();
    await rateLimit("account-export", user.id, 3, 3600);
    const profile = legalProfile();
    const [account, memberships, consentRecords, requests, activities, savedViews, aiConnections] = await Promise.all([
      db.user.findUnique({
        where: { id: user.id },
        select: { id: true, name: true, email: true, emailVerifiedAt: true, googleSubject: true, termsAcceptedAt: true, termsVersion: true, accountConsentAt: true, accountNoticeVersion: true, nomineeName: true, nomineeEmail: true, nomineeRelationship: true, nominatedAt: true, createdAt: true },
      }),
      db.organizationMember.findMany({ where: { userId: user.id }, include: { organization: { select: { name: true } } }, orderBy: { createdAt: "asc" } }),
      db.consentRecord.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
      db.privacyRequest.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 }),
      db.activity.findMany({ where: { actorId: user.id }, orderBy: { createdAt: "desc" }, take: 200, select: { action: true, createdAt: true } }),
      db.savedInboxView.findMany({ where: { userId: user.id }, select: { name: true, createdAt: true } }),
      db.mcpConnection.findMany({
        where: { membership: { userId: user.id } },
        select: {
          client: { select: { name: true } },
          membership: { select: { organization: { select: { name: true } } } },
          canManage: true,
          createdAt: true,
          expiresAt: true,
        },
      }),
    ]);
    if (!account) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    const payload = {
      exportedAt: new Date().toISOString(),
      scope: "Account data d3CRM holds about you as the account holder. Workspace business records (enquiries, notes, templates) are controlled by the workspace's business; request those from it.",
      account: {
        name: account.name,
        email: account.email,
        emailVerifiedAt: account.emailVerifiedAt?.toISOString() ?? null,
        googleAccountId: account.googleSubject,
        createdAt: account.createdAt.toISOString(),
        nominee: account.nomineeName ? { name: account.nomineeName, email: account.nomineeEmail, relationship: account.nomineeRelationship, nominatedAt: account.nominatedAt?.toISOString() ?? null } : null,
      },
      workspaces: memberships.map(membership => ({ name: membership.organization.name, role: membership.role, joinedAt: membership.createdAt.toISOString() })),
      consentHistory: consentRecords.map(record => ({ purpose: record.purpose, action: record.action, noticeVersion: record.noticeVersion, channel: record.channel, at: record.createdAt.toISOString() })),
      privacyRequests: requests.map(request => ({ kind: request.kind, status: request.status, filedAt: request.createdAt.toISOString(), dueAt: request.dueAt.toISOString(), resolvedAt: request.resolvedAt?.toISOString() ?? null })),
      yourRecentActivity: activities.map(activity => ({ action: activity.action, at: activity.createdAt.toISOString() })),
      savedViewNames: savedViews.map(view => view.name),
      aiConnections: aiConnections.map(connection => ({
        app: connection.client.name,
        workspace: connection.membership.organization.name,
        approvedAccess: connection.canManage ? "manage" : "read",
        approvedAt: connection.createdAt.toISOString(),
        expiresAt: connection.expiresAt.toISOString(),
      })),
      sharedWith: [
        { processor: "Hosting, database, and backup services", dataCategories: "All stored account data", identity: profile?.infrastructure ?? "Disclosed before new registration opens." },
        { processor: "Resend (email delivery)", dataCategories: "Email address and account messages (verification, password recovery, enquiry alerts)", identity: "https://resend.com/legal/privacy-policy" },
        ...(consentRecords.some(record => record.purpose === "GOOGLE_SIGN_IN") ? [{
          processor: "Google (optional sign-in)",
          dataCategories: "Google handles the sign-in request and provides your email, verification status, and account identifier to d3CRM.",
          identity: "https://policies.google.com/privacy",
        }] : []),
        { processor: "Dodo Payments / Stripe (billing, when enabled)", dataCategories: "Billing contact, workspace name, payment and subscription identifiers", identity: "https://dodopayments.com/privacy-policy.html / https://stripe.com/privacy" },
        { processor: "Workspace members of workspaces you belong to", dataCategories: "Your name, email, role, and activity", identity: "Controlled by each workspace's owner" },
      ],
      noticeVersion: { termsVersion: account.termsVersion, accountNoticeVersion: account.accountNoticeVersion, termsAcceptedAt: account.termsAcceptedAt?.toISOString() ?? null, accountConsentAt: account.accountConsentAt?.toISOString() ?? null },
    };
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="d3crm-account-data-${new Date().toISOString().slice(0, 10)}.json"`,
        "Cache-Control": "no-store",
      },
    });
  }
  catch (error) {
    if (error instanceof RequestError) return NextResponse.json({ error: error.message }, { status: error.status, headers: error.status === 429 ? { "Retry-After": "3600" } : {} });
    throw error;
  }
}
