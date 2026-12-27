"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { callbackPath } from "@/lib/navigation";

export default function SignInForm({ googleEnabled, initialError = "" }: { googleEnabled: boolean; initialError?: string }) {
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirect: false });
      if (result?.ok) {
        window.location.href = callbackPath(window.location.search);
        return;
      }
      setError("Unable to sign in. Check your details, or wait before trying again.");
    } catch {
      setError("Could not connect. Try again.");
    }
    setPending(false);
  }

  return (
    <section aria-labelledby="sign-in-title">
      <div className="account-title"><h1 id="sign-in-title">Sign in to d3CRM</h1></div>
      {/* Without a method, a press before the page is ready would put the password into the address. */}
      <form onSubmit={submit} method="post" className="form" aria-busy={pending}>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <Label className="field">
          <span>Email</span>
          <Input name="email" type="email" autoComplete="email" required autoFocus />
        </Label>
        <Label className="field">
          <span>Password</span>
          <Input name="password" type="password" autoComplete="current-password" required minLength={8} />
        </Label>
        <Button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
        <Link className="account-side" href="/forgot-password">Forgot password?</Link>
      </form>
      {googleEnabled && (
        <div className="account-google">
          <GoogleSignInButton />
          <Link className="note" href="/account-data-notice#google-sign-in">Google sign-in and your data</Link>
        </div>
      )}
      <p className="account-switch">New to d3CRM? <Link href="/sign-up">Create an account</Link></p>
    </section>
  );
}
