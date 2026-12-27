"use client";

import { signOut } from "next-auth/react";
import { useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { acceptInvitation } from "@/lib/actions/organization";

export function AcceptInvitation({ token }: { token: string }) {
  const [state, action, pending] = useActionState(acceptInvitation, {});
  const signInAgain = `/sign-in?callbackUrl=${encodeURIComponent(`/invitations?token=${token}`)}`;
  return (
    <form action={action} className="form">
      <input type="hidden" name="token" value={token} />
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <Button disabled={pending}>{pending ? "Joining…" : "Accept invitation"}</Button>
      {/* The sign-in page sends a signed-in person away, so changing account starts with signing out. */}
      <Button type="button" variant="ghost" onClick={() => signOut({ callbackUrl: signInAgain })}>Use another account</Button>
    </form>
  );
}
