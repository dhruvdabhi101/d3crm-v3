"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { googleSignInNoticeVersion, legalVersion } from "@/lib/legal";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { callbackPath } from "@/lib/navigation";

type SignUpFormProps = { googleEnabled: boolean; useGoogle: boolean; initialError?: string };

export default function SignUpForm({ googleEnabled, useGoogle, initialError = "" }: SignUpFormProps) {
  const [google, setGoogle] = useState(useGoogle);
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const details = {
      name: form.get("name"),
      organization: form.get("organization"),
      acceptedTerms: form.get("acceptedTerms") === "on",
      accountConsent: form.get("accountConsent") === "on",
      legalVersion,
    };
    const data = google
      ? { ...details, method: "google", googleConsent: form.get("googleConsent") === "on", googleNoticeVersion: googleSignInNoticeVersion }
      : { ...details, email: form.get("email"), password: form.get("password") };
    try {
      const response = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!response.ok) {
        const body = await response.json();
        setError(body.error ?? "Could not create your account.");
        setPending(false);
        return;
      }
      const callbackUrl = callbackPath(window.location.search);
      if ("method" in data) {
        await signIn("google", { callbackUrl }, { flow: "signup", prompt: "select_account" });
      } else {
        await signIn("credentials", { email: data.email, password: data.password, callbackUrl });
      }
    } catch {
      setError("Could not connect. Try again.");
      setPending(false);
    }
  }

  return (
    <section className="auth-card">
      <div className="auth-heading">
        <h1>Create your workspace</h1>
        <p>One form with unlimited entries, free.</p>
      </div>
      <form onSubmit={submit} className="auth-form">
        {googleEnabled && (
          google ? (
            <Button key="email" type="button" variant="outline" className="button button-secondary button-wide" disabled={pending} onClick={() => { setGoogle(false); setError(""); }}>
              Use email and password
            </Button>
          ) : (
            <button key="google" type="button" className="google-sign-in-button" disabled={pending} onClick={() => { setGoogle(true); setError(""); }}>
              <Image src="/google-sign-in.png" alt="Sign up with Google" width={180} height={40} unoptimized />
            </button>
          )
        )}
        {error && (
          <Alert variant="destructive" className="form-error" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="two-fields">
          <Label className="field">
            <span>Your name</span>
            <Input name="name" autoComplete="name" required minLength={2} maxLength={80} />
          </Label>
          <Label className="field">
            <span>Organization</span>
            <Input name="organization" autoComplete="organization" required minLength={2} maxLength={100} />
          </Label>
        </div>
        {!google && (
          <>
            <Label className="field">
              <span>Email</span>
              <Input name="email" type="email" autoComplete="email" required />
            </Label>
            <Label className="field">
              <span>Password</span>
              <Input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} aria-describedby="signup-password-help" />
              <small id="signup-password-help">At least 8 characters.</small>
            </Label>
          </>
        )}
        <div className="legal-check">
          <Checkbox id="accepted-terms" name="acceptedTerms" required />
          <Label htmlFor="accepted-terms">I am at least 18, can act for this workspace, and agree to the <Link href="/terms" target="_blank" rel="noopener">Terms of Service</Link>, including the <Link href="/data-processing" target="_blank" rel="noopener">Data Processing Agreement</Link>.</Label>
        </div>
        <div className="legal-check">
          <Checkbox id="account-consent" name="accountConsent" required />
          <Label htmlFor="account-consent">I consent to using my name, email, {google ? "" : "password, "}and workspace details to create and operate my account as explained in the <Link href="/account-data-notice" target="_blank" rel="noopener">Account Data Notice</Link>. I can withdraw this consent in Settings or through the privacy contact.</Label>
        </div>
        {google && (
          <div className="legal-check">
            <Checkbox id="google-consent" name="googleConsent" required />
            <Label htmlFor="google-consent">I agree to use my Google email, verification status, and account ID for sign-in. d3CRM keeps the ID until I withdraw this consent in Settings. <Link href="/account-data-notice#google-sign-in" target="_blank" rel="noopener">Read how Google sign-in works</Link>.</Label>
          </div>
        )}
        <p className="legal-signup-note">The <Link href="/privacy" target="_blank" rel="noopener">Privacy Policy</Link> explains security, cookies, providers, and your rights.</p>
        <Button variant="default" className="button button-primary button-wide" disabled={pending}>
          {pending ? (google ? "Opening Google…" : "Creating workspace…") : <>{google ? "Continue to Google" : "Create workspace"} <ArrowRight size={16} /></>}
        </Button>
      </form>
      <p className="auth-switch">Already have an account? <Link href="/sign-in">Sign in</Link></p>
    </section>
  );
}
