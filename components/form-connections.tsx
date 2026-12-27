"use client";
import { useState, useTransition, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/copy-button";
import { updateFormConnections, type ConnectionState } from "@/lib/actions/forms";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
type Connections = {
  id: string;
  members: { email: string; name: string; verified: boolean }[];
  emails: string[];
  url: string | null;
  hasSecret: boolean;
  mailEnabled: boolean;
};
export function FormConnections(props: Connections) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <Button variant="ghost">Edit alerts and webhook</Button>
      </SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>Notifications and webhook</SheetTitle>
        </SheetHeader>
        <div className="sheet-body">
          <ConnectionSettings {...props} pending={pending} start={start} close={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
function ConnectionSettings({
  id,
  members,
  emails,
  url,
  hasSecret,
  mailEnabled,
  close,
  pending,
  start,
}: Connections & { close: () => void; pending: boolean; start: React.TransitionStartFunction }) {
  const [state, setState] = useState<ConnectionState>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    start(async () => {
      try {
        const result = await updateFormConnections(id, {}, data);
        setState(result);
        if (result.success && !result.secret) {
          close();
          toast(result.success);
        }
      } catch {
        setState({ error: "Could not save your settings. Check your connection and try again." });
      }
    });
  }
  if (state.secret)
    return (
      <div className="stack">
        <p role="status">
          {state.success} Copy your signing secret before closing this panel. You won’t see it again.
        </p>
        <code className="code">{state.secret}</code>
        <div className="actions">
          <CopyButton primary label="Copy secret" value={state.secret} />
          <Button variant="outline" onClick={close}>
            Done
          </Button>
        </div>
      </div>
    );
  return (
    <form onSubmit={submit} className="form" aria-busy={pending}>
      <fieldset>
        <legend>Email alerts</legend>
        {!mailEnabled && <p className="note">Email delivery is unavailable. Contact the administrator.</p>}
        {members.map((member) => (
          <Label className="check" key={member.email}>
            <input
              type="checkbox"
              name="notificationEmails"
              value={member.email}
              defaultChecked={emails.includes(member.email)}
              disabled={!mailEnabled || !member.verified}
            />
            <span>
              {member.name} <small>{member.verified ? member.email : "Email not verified"}</small>
            </span>
          </Label>
        ))}
      </fieldset>
      <Label className="field">
        <span>Webhook URL</span>
        <input
          name="webhookUrl"
          type="url"
          defaultValue={url ?? ""}
          placeholder="https://example.com/webhook"
          maxLength={2000}
          aria-describedby="webhook-help"
        />
        <small id="webhook-help">
          Send each enquiry to another app. Use its public HTTPS address or leave blank to turn this off.
        </small>
      </Label>
      {hasSecret && (
        <Label className="check">
          <input type="checkbox" name="rotateSecret" />
          Rotate signing secret
        </Label>
      )}
      {state.error && <Alert variant="destructive">{state.error}</Alert>}
      <div className="actions">
        <Button disabled={pending}>{pending ? "Saving…" : "Save connections"}</Button>
      </div>
    </form>
  );
}
