"use client";

import { CircleCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

let show: ((text: string) => void) | undefined;

/** Says that something worked. A problem is shown beside the form instead, and stays. */
export const toast = (text: string) => show?.(text);

export function Toaster() {
  const [note, setNote] = useState<{ text: string }>();
  useEffect(() => {
    show = text => setNote({ text });
    return () => { show = undefined; };
  }, []);
  useEffect(() => {
    if (!note) return;
    // About the time it takes to read it twice.
    const timer = setTimeout(() => setNote(undefined), Math.max(3500, note.text.length * 90));
    return () => clearTimeout(timer);
  }, [note]);
  return (
    <div aria-live="polite">
      {note && (
        <div className="toast">
          <CircleCheck size={16} aria-hidden="true" />
          {note.text}
          <Button variant="ghost" size="icon" aria-label="Dismiss" onClick={() => setNote(undefined)}><X size={14} /></Button>
        </div>
      )}
    </div>
  );
}
