"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AccountAction = "reset-request" | "reset-password" | "verify-email" | "verification-request";

const LABELS: Record<AccountAction, string> = {
  "reset-request": "Send reset link",
  "reset-password": "Change password",
  "verify-email": "Verify email",
  "verification-request": "Send verification email",
};

export function AccountForm({ action, token = "" }: { action: AccountAction; token?: string }) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const needsToken = action === "verify-email" || action === "reset-password";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/account/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token || undefined, email: form.get("email") ?? undefined, password: form.get("password") ?? undefined }),
      });
      const body = await response.json();
      if (response.ok) setMessage(body.message);
      else setError(body.error ?? "Please try again.");
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setPending(false);
    }
  }

  // The link in the email carries the token. Without it a button here could only stay grey.
  if (needsToken && !token) return (
    <Button asChild variant="outline"><Link href={action === "verify-email" ? "/settings" : "/forgot-password"}>{action === "verify-email" ? "Open settings" : "Send a new link"}</Link></Button>
  );
  if (message) return (
    <div className="form">
      <Alert tone="good" role="status"><AlertDescription>{message}</AlertDescription></Alert>
      {action !== "verification-request" && (
        <Button asChild variant="outline"><Link href={action === "verify-email" ? "/dashboard" : "/sign-in"}>{action === "verify-email" ? "Open your workspace" : "Back to sign in"}</Link></Button>
      )}
    </div>
  );
  return (
    <form onSubmit={submit} method="post" className="form" aria-busy={pending}>
      {action === "reset-request" && (
        <Label className="field">
          <span>Email</span>
          <Input name="email" type="email" autoComplete="email" required maxLength={254} />
        </Label>
      )}
      {action === "reset-password" && (
        <Label className="field">
          <span>New password</span>
          <Input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} aria-describedby="new-password-help" />
          <small id="new-password-help">At least 8 characters; at most 72 bytes.</small>
        </Label>
      )}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <Button variant={action === "verification-request" ? "outline" : "default"} disabled={pending}>
        {action.includes("request") && <Mail size={15} aria-hidden="true" />}
        {pending ? "Please wait…" : LABELS[action]}
      </Button>
    </form>
  );
}
