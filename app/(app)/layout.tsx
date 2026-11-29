import { AppShell } from "@/components/app-shell";
import { getCurrentContext } from "@/lib/permissions";
import { db } from "@/lib/db";
import { consentState, needsRenotice } from "@/lib/privacy";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { organization, user, membership } = await getCurrentContext();
  const memberships = await db.organizationMember.findMany({ where: { userId: user.id }, include: { organization: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } });
  const organizations = memberships.map((item) => ({ id: item.organization.id, name: item.organization.name, role: item.role }));
  // Section 5(2): a user who has not accepted the current notice revision gets an in-app re-notice.
  const latestAccountRecord = await db.consentRecord.findFirst({ where: { userId: user.id, purpose: "ACCOUNT" }, orderBy: { createdAt: "desc" }, select: { action: true } });
  const renotice = needsRenotice(consentState(user), latestAccountRecord?.action === "WITHDRAW");
  return <AppShell organizationId={organization.id} organizations={organizations} user={user} canAdmin={["OWNER", "ADMIN"].includes(membership.role)}>{!user.emailVerifiedAt && <div className="verification-banner">Your email is not verified. <Link href="/settings">Verify email</Link></div>}{renotice && <div className="renotice-banner">The account notice has changed. <Link href="/settings/privacy">Review and confirm it</Link></div>}{children}</AppShell>;
}
