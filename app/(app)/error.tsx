"use client";

import { CloudOff } from "lucide-react";
import Link from "next/link";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";

/** The page broke while it was being put together. The rail stays, so nobody is stuck here. */
export default function WorkspaceError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Empty icon={CloudOff} title="This page did not load" hint="Nothing you saved is lost. Try again, or go to another page and come back.">
      <Button onClick={reset}>Try again</Button>
      <Button asChild variant="outline"><Link href="/submissions">Open the inbox</Link></Button>
    </Empty>
  );
}
