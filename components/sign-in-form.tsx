"use client";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { ArrowRight } from "lucide-react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { callbackPath } from "@/lib/navigation";

export default function SignInForm({ googleEnabled, initialError = "" }: { googleEnabled: boolean; initialError?: string }) {
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    const form = new FormData(event.currentTarget);
    let result;
    try { result = await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirect: false }); }
    catch { setError("Could not connect. Try again."); setPending(false); return; }
    if (!result?.ok) { setError("Unable to sign in. Check your details, or wait before trying again."); setPending(false); return; }
    window.location.href = callbackPath(window.location.search);
  }
  return (
    <section className="auth-card">
      <div className="auth-heading"><h1>Sign in</h1></div>
      <form onSubmit={submit} className="auth-form">
        {error && (
          <Alert variant="destructive" className="form-error" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Label className="field">
          <span>Email</span>
          <Input name="email" type="email" autoComplete="email" required autoFocus />
        </Label>
        <Label className="field">
          <span>Password</span>
          <Input name="password" type="password" autoComplete="current-password" required minLength={8} />
        </Label>
        <Link className="text-link" href="/forgot-password">Forgot password?</Link>
        <Button variant="default" className="button button-primary button-wide" disabled={pending}>
          {pending ? "Signing in…" : <>Sign in <ArrowRight size={16} /></>}
        </Button>
      </form>
      {googleEnabled && (
        <div className="google-sign-in">
          <Link className="text-link" href="/account-data-notice#google-sign-in">Google sign-in and your data</Link>
          <GoogleSignInButton />
        </div>
      )}
      <p className="auth-switch">New to d3CRM? <Link href="/sign-up">Create an account</Link></p>
    </section>
  );
}
