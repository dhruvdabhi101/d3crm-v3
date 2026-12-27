"use client";

import Link from "next/link";
import { Mark } from "@/components/brand";
import { Button } from "@/components/ui/button";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="alone">
      <Mark size={32} />
      <h1>This page did not load</h1>
      <p>Try again in a minute.</p>
      <div className="actions">
        <Button onClick={reset}>Try again</Button>
        <Button asChild variant="outline"><Link href="/">Go to homepage</Link></Button>
      </div>
    </main>
  );
}
