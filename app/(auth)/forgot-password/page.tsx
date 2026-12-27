import Link from "next/link";
import { AccountForm } from "@/components/account-form";

export default function ForgotPasswordPage() {
  return (
    <section aria-labelledby="forgot-title">
      <div className="account-title">
        <h1 id="forgot-title">Reset your password</h1>
        <p>We will email you a link to recover your account.</p>
      </div>
      <AccountForm action="reset-request" />
      <p className="account-switch"><Link href="/sign-in">Back to sign in</Link></p>
    </section>
  );
}
