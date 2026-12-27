import SignUpForm from "@/components/sign-up-form";
import { googleSignInEnabled } from "@/lib/auth";
import { redirectSignedInUser } from "@/lib/permissions";
import { legalProfile } from "@/lib/legal-contact";
import Link from "next/link";

const googleErrors: Record<string, string> = {
  "google-email": "Choose a Gmail or Google Workspace account, or sign up with email and password.",
  "google-conflict": "This email or workspace name is already in use. Sign in to your existing account or try a different workspace name.",
  "google-expired": "The Google signup request expired. Review your details and try again.",
  "google-failed": "Could not complete Google signup. Try again or use email and password.",
};

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ method?: string; error?: string }> }) {
  await redirectSignedInUser();
  if (process.env.NODE_ENV === "production" && !legalProfile()) return (
    <section aria-labelledby="closed-title">
      <div className="account-title">
        <h1 id="closed-title">Registration will open soon</h1>
        <p>New accounts are temporarily unavailable. You can still <Link href="/demo">explore the demo</Link> or <Link href="/sign-in">sign in to an existing account</Link>.</p>
      </div>
    </section>
  );
  const { method, error } = await searchParams;
  return <SignUpForm googleEnabled={googleSignInEnabled} useGoogle={googleSignInEnabled && method === "google"} initialError={error && Object.hasOwn(googleErrors, error) ? googleErrors[error] : undefined} />;
}
