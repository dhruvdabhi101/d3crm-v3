"use client";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function CopyButton({
  value,
  label = "Copy",
  primary = false,
}: {
  value: string;
  label?: string;
  primary?: boolean;
}) {
  const [lastCopy, setCopied] = useState<string>();
  const copied = lastCopy === value;
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copying = useRef(false);
  useEffect(
    () => () => {
      if (reset.current) clearTimeout(reset.current);
    },
    [],
  );
  async function copy() {
    if (copying.current) return;
    copying.current = true;
    setPending(true);
    setError(false);
    setCopied(undefined);
    if (reset.current) clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      reset.current = setTimeout(() => setCopied(undefined), 1600);
    } catch {
      setError(true);
    } finally {
      copying.current = false;
      setPending(false);
    }
  }
  return (
    <>
      <Button
        variant={primary ? "default" : "outline"}
        size={primary ? "default" : "sm"}
        type="button"
        onClick={copy}
        disabled={pending}
        aria-busy={pending}
      >
        {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
        <span className="button-label">
          <span aria-hidden="true" className="button-label-size">
            {label}
          </span>
          <span aria-hidden="true" className="button-label-size">
            Copied
          </span>
          <span aria-live="polite">{copied ? "Copied" : label}</span>
        </span>
      </Button>
      {error && <Alert variant="destructive">Could not copy. Select and copy the text manually.</Alert>}
    </>
  );
}
