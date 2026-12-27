import { getServerSession } from "next-auth";
import Link from "next/link";
import { AcceptInvitation } from "@/components/accept-invitation";
import { Button } from "@/components/ui/button";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { tokenHash } from "@/lib/security";

export const metadata = { title: "Invitation" };

export default async function InvitationPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const invitation = /^[A-Za-z0-9_-]{43}$/.test(token)
    ? await db.invitation.findFirst({ where: { tokenHash: tokenHash(token), expiresAt: { gt: new Date() } }, include: { organization: { select: { name: true } } } })
    : null;
  const session = await getServerSession(authOptions);
  const signedIn = Boolean(session?.user.id);
  const callback = encodeURIComponent(`/invitations?token=${token}`);
  return (
    <section aria-labelledby="invitation-title">
      <div className="account-title">
        <h1 id="invitation-title">{invitation ? `Join ${invitation.organization.name}` : "Invitation unavailable"}</h1>
        <p>{invitation ? "Sign in with the email address that received this invitation." : "Ask the workspace owner for a new invitation."}</p>
        {invitation && signedIn && <p>You are signed in as <strong>{session?.user.email}</strong>.</p>}
      </div>
      {!invitation && (
        <div className="form">
          <Button asChild variant="outline">
            <Link href={signedIn ? "/dashboard" : "/sign-in"}>{signedIn ? "Open your workspace" : "Sign in"}</Link>
          </Button>
        </div>
      )}
      {invitation && signedIn && <AcceptInvitation token={token} />}
      {invitation && !signedIn && (
        <>
          <div className="form">
            <Button asChild>
              <Link href={`/sign-in?callbackUrl=${callback}`}>Sign in</Link>
            </Button>
          </div>
          <p className="account-switch">
            New here? <Link className="link" href={`/sign-up?callbackUrl=${callback}`}>Create account</Link>
          </p>
        </>
      )}
    </section>
  );
}
