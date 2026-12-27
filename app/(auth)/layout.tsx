import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/brand";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="account">
      <Link className="account-mark" href="/" aria-label="d3CRM home"><Mark size={32} /></Link>
      {children}
      <p className="account-foot">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </p>
    </main>
  );
}
