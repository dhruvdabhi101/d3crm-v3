import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="alone">
      <Brand href="/" />
      <h1>Page not found</h1>
      <p>Error 404. This link may be out of date, or the page may have moved.</p>
      <div className="actions">
        <Button asChild>
          <Link href="/">Go to homepage</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Open workspace</Link>
        </Button>
      </div>
    </main>
  );
}
