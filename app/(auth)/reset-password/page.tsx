import { AccountForm } from "@/components/account-form";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <section aria-labelledby="reset-title">
      <div className="account-title">
        <h1 id="reset-title">Choose a new password</h1>
        <p>{token ? "Your other sessions will be signed out." : "Open the reset link from your email."}</p>
      </div>
      <AccountForm action="reset-password" token={token} />
    </section>
  );
}
