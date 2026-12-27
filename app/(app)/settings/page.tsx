import { Role } from "@prisma/client";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";
import { BillingControls } from "@/components/billing-controls";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { AddPersonSheet, ChangeRoleSheet, OrganizationNameForm, RemoveMemberForm, TransferOwnershipForm } from "@/components/organization-settings-forms";
import { Group, Page, Row } from "@/components/page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cancelInvitation } from "@/lib/actions/organization";
import { googleSignInEnabled } from "@/lib/auth";
import { billingConfigured, dodoConfigured, planLimits, usageSummary } from "@/lib/billing";
import { db } from "@/lib/db";
import { dodoTerminal } from "@/lib/dodo-billing";
import { getCurrentContext } from "@/lib/permissions";

export const metadata = { title: "Settings" };

const roleName = (role: Role) => role.charAt(0) + role.slice(1).toLowerCase();
const counted = (count: number, word: string) => `${count.toLocaleString("en")} ${word}${count === 1 ? "" : "s"}`;

/** What to say when the payment pages send somebody back here. */
function checkoutNote(billing: string | undefined, plan: "FREE" | "PRO") {
  if (billing === "cancelled") return "Checkout was cancelled. Your plan has not changed.";
  if ((billing === "success" || billing === "confirming") && plan === "FREE") return "Your plan updates when your payment is confirmed.";
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ google?: string; billing?: string }> }) {
  const { organization, membership, session, user } = await getCurrentContext();
  const { google, billing } = await searchParams;
  const canAdmin = membership.role === Role.OWNER || membership.role === Role.ADMIN;
  const isOwner = membership.role === Role.OWNER;
  const [googleAccount, members, invitations, formUsage, templateCount, appCount] = await Promise.all([
    db.user.findUnique({ where: { id: user.id }, select: { googleSubject: true, googleConsentAt: true } }),
    db.organizationMember.findMany({ where: { organizationId: organization.id }, include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: "asc" } }),
    isOwner ? db.invitation.findMany({ where: { organizationId: organization.id, expiresAt: { gt: new Date() } }, orderBy: { expiresAt: "asc" } }) : [],
    db.form.count({ where: { organizationId: organization.id, status: { not: "ARCHIVED" } } }),
    db.replyTemplate.count({ where: { organizationId: organization.id } }),
    db.mcpConnection.count({ where: { membershipId: membership.id, sessionVersion: session.user.sessionVersion, expiresAt: { gt: new Date() } } }),
  ]);
  const others = members.filter(member => member.id !== membership.id).map(member => ({ id: member.id, name: member.user.name, email: member.user.email }));

  const usage = usageSummary(organization);
  const limits = planLimits(organization.plan, organization.id);
  const free = organization.plan === "FREE";
  const canBuy = billingConfigured(organization.id);
  const awaitingPayment = dodoConfigured(organization.id) && organization.dodoCheckoutId && !organization.dodoSubscriptionId;
  const returned = checkoutNote(billing, organization.plan);

  const googleFailed = googleSignInEnabled && google === "connection-failed";
  const googleWithdrawn = google === "withdrawn" && !googleAccount?.googleConsentAt;
  const canConnect = googleSignInEnabled && Boolean(user.emailVerifiedAt) && !googleAccount?.googleSubject;
  const showGoogle = googleFailed || googleWithdrawn || canConnect || Boolean(googleAccount?.googleSubject || googleAccount?.googleConsentAt);

  return (
    <Page title="Settings" layout="narrow">
      {/* Keyed so that switching workspace starts every field afresh. */}
      <div className="settings" key={organization.id}>
        <Group title="Workspace">
          {canAdmin ? (
            <div className="pad">
              <OrganizationNameForm name={organization.name} />
            </div>
          ) : (
            <Row title={organization.name} sub="Only an owner or admin can change the name." />
          )}
        </Group>

        <Group
          title="Team"
          count={members.length}
          action={isOwner && <AddPersonSheet />}
          hint={members.length === 1 && isOwner ? "Only you so far. Add a person to share the work. Viewers can read and export only." : "Viewers can read and export only."}
        >
          {members.map(member => (
            <Row key={member.id} title={member.user.name} sub={member.user.email}>
              <span>
                {roleName(member.role)}
                {member.id === membership.id && " (you)"}
              </span>
              {isOwner && member.id !== membership.id && (
                <ChangeRoleSheet name={member.user.name} email={member.user.email} role={member.role} />
              )}
            </Row>
          ))}
          {invitations.map(invitation => (
            <Row key={invitation.id} title={invitation.email} sub={`Invited as ${invitation.role.toLowerCase()}`}>
              <Badge tone="warn">Pending</Badge>
              <form action={cancelInvitation} className="form">
                <input type="hidden" name="id" value={invitation.id} />
                <Button variant="ghost" aria-label={`Cancel invitation for ${invitation.email}`}>Cancel invitation</Button>
              </form>
            </Row>
          ))}
          {/* Always here, and empty for everybody but an owner with a team: the form that hands
              ownership over must still exist to say that it worked. */}
          <div className={isOwner && others.length ? "pad team-access" : "team-access"}>
            <RemoveMemberForm members={isOwner ? others : []} />
            <TransferOwnershipForm members={isOwner ? others : []} />
          </div>
        </Group>

        <Group title="Subscription" id="subscription">
          <div className="pad">
            {returned && (
              <Alert role="status">
                <AlertDescription>{returned}</AlertDescription>
              </Alert>
            )}
            <div className="spread">
              <div className="plan">
                <strong>{free ? "Free" : "Pro"} plan</strong>
                <small>
                  Forms: {formUsage}{Number.isFinite(limits.forms) && ` of ${limits.forms}`} · Enquiries this month (UTC): {usage.count.toLocaleString("en")}
                </small>
              </div>
              {canBuy && isOwner && (
                <BillingControls
                  workspaceId={organization.id}
                  portal={Boolean(organization.stripeSubscriptionId || (organization.dodoSubscriptionId && !dodoTerminal(organization.subscriptionStatus)))}
                />
              )}
            </div>
            <p className="note">
              {free ? "Free includes one form with unlimited entries." : "Your forms can receive unlimited entries."}
              {free && canBuy && " Upgrade to a monthly subscription to add more forms."}
              {free && canBuy && !isOwner && " Only the owner can upgrade."}
            </p>
            {awaitingPayment && !returned && <p className="note">After checkout, your plan updates when your payment is confirmed.</p>}
          </div>
        </Group>

        <Group title="Your account">
          <Row title={user.name} sub={user.email}>
            <Badge tone={user.emailVerifiedAt ? "good" : "warn"}>{user.emailVerifiedAt ? "Email verified" : "Email not verified"}</Badge>
          </Row>
          {!user.emailVerifiedAt && (
            <div className="pad">
              <AccountForm action="verification-request" />
            </div>
          )}
          {showGoogle && (
            <div className="pad">
              {googleFailed && (
                <Alert variant="destructive">
                  <AlertDescription>Could not connect Google. Verify your d3CRM email and choose a Google account with the same address.</AlertDescription>
                </Alert>
              )}
              {googleWithdrawn && (
                <Alert tone="good" role="status">
                  <AlertDescription>
                    Google sign-in consent withdrawn. Sign in with your password or <Link className="link" href="/forgot-password">set one by email</Link>.
                  </AlertDescription>
                </Alert>
              )}
              {googleAccount?.googleSubject && <p>Google sign-in is connected.</p>}
              {canConnect && (
                <>
                  <p>Google shares your email, its verification status, and a Google account ID. We use them to match your account and store the ID for future sign-ins. You can withdraw here and keep signing in with your password.</p>
                  <p><Link href="/account-data-notice#google-sign-in">Google sign-in and your data</Link></p>
                  {user.accountConsentAt
                    ? <GoogleSignInButton action="connect" />
                    : <p><Link href="/settings/privacy">Review your account consent</Link> before connecting Google.</p>}
                </>
              )}
              {googleAccount?.googleConsentAt && (
                <>
                  <p>After disconnecting Google, you can sign in with your password or <Link href="/forgot-password">set one by email</Link>.</p>
                  <GoogleSignInButton action="disconnect" />
                </>
              )}
            </div>
          )}
        </Group>

        <Group title="Reply templates">
          <Row
            title={templateCount ? `${counted(templateCount, "template")} saved` : "No templates yet"}
            sub={templateCount
              ? "Pick one when you answer an enquiry."
              : canAdmin ? "Save a reply you write often, then pick it when you answer an enquiry." : "An owner or admin can add the replies your team writes often."}
          >
            <Button asChild variant="outline">
              <Link href="/templates">Reply templates</Link>
            </Button>
          </Row>
        </Group>

        <Group title="AI connections">
          <Row
            title={appCount ? `${counted(appCount, "app")} connected` : "No AI apps connected"}
            sub="Connect an AI app to view or manage forms in this workspace."
          >
            <Button asChild variant="outline">
              <Link href="/settings/mcp">Manage AI connections</Link>
            </Button>
          </Row>
        </Group>

        <Group title="Privacy and legal">
          <Row title="Your consent and data" sub="Review your consent, withdraw it, download your account data, or file a privacy request.">
            <Button asChild variant="outline">
              <Link href="/settings/privacy">Privacy settings</Link>
            </Button>
          </Row>
          <div className="pad">
            <p className="note">
              Read the <Link href="/privacy">Privacy Policy</Link>, <Link href="/terms">Terms of Service</Link>, and <Link href="/data-processing">Data Processing Agreement</Link>.
            </p>
          </div>
        </Group>
      </div>
    </Page>
  );
}
