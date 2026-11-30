
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Button } from "@/components/ui/button";
import { Role } from "@prisma/client";
import { PageHeader } from "@/components/page-header";
import { AddMemberForm, InviteMemberForm, RemoveMemberForm, OrganizationNameForm, TransferOwnershipForm } from "@/components/organization-settings-forms";
import { db } from "@/lib/db";
import { getCurrentContext } from "@/lib/permissions";
import { AccountForm } from "@/components/account-form";
import { cancelInvitation } from "@/lib/actions/organization";
import { Mail, X } from "lucide-react";
import Link from "next/link";
import { BillingControls } from "@/components/billing-controls";
import { billingConfigured, dodoConfigured, planLimits, usageSummary } from "@/lib/billing";
import { dodoTerminal } from "@/lib/dodo-billing";

export default async function SettingsPage() {
  const { organization, membership, user } = await getCurrentContext();
  const members = await db.organizationMember.findMany({ where: { organizationId: organization.id }, include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: "asc" } });
  const canAdmin = membership.role === Role.OWNER || membership.role === Role.ADMIN;
  const isOwner = membership.role === Role.OWNER;
  const invitations = isOwner ? await db.invitation.findMany({ where: { organizationId: organization.id, expiresAt: { gt: new Date() } }, orderBy: { expiresAt: "asc" } }) : [];
  const formUsage = await db.form.count({ where: { organizationId: organization.id, status: { not: "ARCHIVED" } } });
  const usage = usageSummary(organization);
  const limits = planLimits(organization.plan, organization.id);
  return <div className="page page-narrow"><PageHeader title="Settings" action={<Button asChild variant="outline"><Link className="button button-secondary" href="/templates"><Mail size={16} />Reply templates</Link></Button>} />
    <Card className="panel form-section"><div className="section-heading"><div><h2>Organization</h2></div></div><OrganizationNameForm name={organization.name} canAdmin={canAdmin} /></Card>
    <Card className="panel form-section"><div className="section-heading"><div><h2>Members</h2><p>Viewers can read and export only.</p></div></div><div className="member-list">{members.map((item) => <div className="member-row" key={item.id}><span className="avatar">{item.user.name.slice(0, 1).toUpperCase()}</span><span><strong>{item.user.name}</strong><small>{item.user.email}</small></span><em>{item.role.toLowerCase()}</em></div>)}</div>{isOwner && <><InviteMemberForm />{invitations.length > 0 && <div className="pending-invitations">{invitations.map(invitation => <div key={invitation.id}><span>{invitation.email}<small>{invitation.role.toLowerCase()} · Pending</small></span><form action={cancelInvitation}><input type="hidden" name="id" value={invitation.id} /><Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="icon-button" aria-label={`Cancel invitation for ${invitation.email}`}><X size={16} /></Button></TooltipTrigger><TooltipContent>{"Cancel invitation"}</TooltipContent></Tooltip></form></div>)}</div>}<AddMemberForm /><RemoveMemberForm members={members.filter(item => item.id !== membership.id).map(item => ({ id: item.id, name: item.user.name }))} /><TransferOwnershipForm members={members.filter((item) => item.id !== membership.id).map((item) => ({ id: item.id, name: item.user.name, email: item.user.email }))} /></>}</Card>
    <Card className="panel form-section"><div className="section-heading"><div><h2>Account</h2><p>{user.email}</p></div></div><div className="connection-form">{user.emailVerifiedAt ? <Alert className="form-success"><AlertDescription>Email verified</AlertDescription></Alert> : <AccountForm action="verification-request" />}</div></Card>
    <Card className="panel form-section">
      <div className="section-heading">
        <div>
          <h2>AI connections</h2>
          <p>Connect an AI app to view or manage forms in this workspace.</p>
        </div>
      </div>
      <div className="connection-form">
        <Link className="text-link" href="/settings/mcp">Manage AI connections</Link>
      </div>
    </Card>
    <Card id="subscription" className="panel form-section">
      <div className="section-heading">
        <div>
          <h2>Subscription</h2>
          <p>{billingConfigured(organization.id) ? `${organization.plan === "PRO" ? "Pro" : "Free"} plan${organization.subscriptionStatus ? ` · ${organization.subscriptionStatus}` : ""}` : "Billing is not enabled for this workspace."}</p>
        </div>
      </div>
      <div className="connection-form">
        <p>{formUsage}{Number.isFinite(limits.forms) && billingConfigured(organization.id) ? ` / ${limits.forms}` : ""} active forms · {usage.count}{Number.isFinite(usage.limit) ? ` / ${usage.limit}` : ""} enquiries this month (UTC)</p>
        {dodoConfigured(organization.id) && !organization.stripeSubscriptionId && <p>Free includes 100 enquiries each UTC calendar month. Pro is $10 USD per month for unlimited enquiries. You are charged only if you choose to upgrade.</p>}
        {dodoConfigured(organization.id) && organization.dodoCheckoutId && !organization.dodoSubscriptionId && <p>After checkout, your plan updates when your payment is confirmed.</p>}
        {billingConfigured(organization.id) && isOwner && (
          <BillingControls
            workspaceId={organization.id}
            portal={Boolean(organization.stripeSubscriptionId || (organization.dodoSubscriptionId && !dodoTerminal(organization.subscriptionStatus)))}
          />
        )}
      </div>
    </Card>
    <Card className="panel form-section"><div className="section-heading"><div><h2>Privacy and legal</h2><p>Review your consent, withdraw it, download your account data, or file a privacy request in <Link href="/settings/privacy">Privacy settings</Link>. Read the <Link href="/privacy">Privacy Policy</Link>, <Link href="/terms">Terms of Service</Link>, and <Link href="/data-processing">Data Processing Agreement</Link>.</p></div></div></Card>
  </div>;
}
