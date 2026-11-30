import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="not-found-page">
      <Brand href="/" />
      <section className="not-found-card" aria-labelledby="not-found-title">
        <p className="not-found-code">404</p>
        <h1 id="not-found-title">Page not found</h1>
        <p className="not-found-message">This link may be out of date, or the page may have moved.</p>
        <div className="not-found-actions">
          <Button asChild className="button button-primary">
            <Link href="/">Go to homepage <ArrowRight size={16} aria-hidden="true" /></Link>
          </Button>
          <Button asChild variant="outline" className="button button-secondary">
            <Link href="/dashboard">Open workspace</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
