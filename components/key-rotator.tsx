"use client";

import { KeyRound } from "lucide-react";
import { type FormEvent, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui-providers";
import { type FormActionState, rotateFormKey } from "@/lib/actions/forms";

export function KeyRotator({ formId }: { formId: string }) {
  const confirm = useConfirm();
  const [state, setState] = useState<FormActionState>({});
  const [pending, setPending] = useState(false);

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!await confirm({ text: "Rotate this key? Your website will stop sending enquiries until you replace the old key.", yes: "Rotate key", danger: true })) return;
    setPending(true);
    try {
      setState(await rotateFormKey({}, data));
    } catch {
      setState({ error: "Could not confirm the key change. Reload the form to check the key prefix before trying again." });
    }
    setPending(false);
  }

  if (state.created) return (
    <div className="stack">
      <p role="status">Replace your old key on the website. Copy this one before leaving.</p>
      <code className="code">{state.created.key}</code>
      <div className="actions"><CopyButton value={state.created.key} label="Copy key" /></div>
    </div>
  );
  return (
    <form onSubmit={ask} className="form">
      <input type="hidden" name="id" value={formId} />
      {state.error && <Alert variant="destructive">{state.error}</Alert>}
      <div className="actions">
        <Button variant="destructive" disabled={pending}>
          <KeyRound size={14} aria-hidden="true" />
          {pending ? "Rotating…" : "Rotate key"}
        </Button>
      </div>
    </form>
  );
}
