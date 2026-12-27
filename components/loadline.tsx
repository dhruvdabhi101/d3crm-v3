"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * A thin line at the top while the next page is on its way. It waits a moment first, so a
 * fast page shows nothing, and it always ends, so a lost page never leaves it on.
 */
export function Loadline() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [from, setFrom] = useState<string>();
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const press = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a");
      if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.target || link.hasAttribute("download") || link.origin !== location.origin || link.pathname.startsWith("/api/")) return;
      if (link.pathname + link.search === location.pathname + location.search) return;
      clearTimeout(wait);
      wait = setTimeout(() => setFrom(here), 150);
    };
    // Capture runs before the link's own handler, which marks the click as handled.
    document.addEventListener("click", press, true);
    return () => {
      clearTimeout(wait);
      document.removeEventListener("click", press, true);
    };
  }, [here]);
  useEffect(() => {
    if (from === undefined) return;
    const timer = setTimeout(() => setFrom(undefined), 10000);
    return () => clearTimeout(timer);
  }, [from]);
  return from === here ? <div className="loadline" aria-hidden="true" /> : null;
}
