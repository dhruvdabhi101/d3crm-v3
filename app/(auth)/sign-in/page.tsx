import SignInForm from "@/components/sign-in-form";
import { googleSignInEnabled } from "@/lib/auth";
import { redirectSignedInUser } from "@/lib/permissions";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const oauthFailed = googleSignInEnabled && (error === "OAuthSignin" || error === "OAuthCallback" || error === "Callback");
  await redirectSignedInUser(oauthFailed ? "/settings?google=connection-failed" : "/dashboard");

  const googleError = error === "GoogleConnectionRequired"
    ? "If you already have an account, sign in with your password and connect Google in Settings. New to d3CRM? Choose Create an account."
    : oauthFailed
      ? "Google sign-in did not complete. Try again or sign in with your password."
      : undefined;
  return <SignInForm googleEnabled={googleSignInEnabled} initialError={googleSignInEnabled ? googleError : undefined} />;
}
