"use client";
import { Alert } from "@/components/ui/alert";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

import { ArrowRight, CopyPlus, Plug } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { duplicateForm, type FormActionState } from "@/lib/actions/forms";
import { CopyButton } from "@/components/copy-button";
import { StatusPill } from "@/components/status-pill";

type DuplicateProps = { id: string; name: string; verified: boolean };
export function FormDuplicator(props: DuplicateProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <Button variant="ghost">
          <CopyPlus size={15} />
          Duplicate form
        </Button>
      </SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>Duplicate form</SheetTitle>
        </SheetHeader>
        <div className="sheet-body">
          <DraftCopy {...props} pending={pending} setPending={setPending} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
function DraftCopy({
  id,
  name,
  verified,
  pending,
  setPending,
}: DuplicateProps & { pending: boolean; setPending: (value: boolean) => void }) {
  const [state, setState] = useState<FormActionState>({});

  const saving = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const data = new FormData(event.currentTarget);
    saving.current = true;
    setPending(true);
    setState({});
    try {
      setState(await duplicateForm(id, {}, data));
    } catch {
      setState({ error: "Could not duplicate the form. Try again." });
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  if (state.created)
    return (
      <section className="stack" aria-label="Duplicated form">
        <div className="actions">
          <h2>{state.created.name}</h2>
          <StatusPill status="DRAFT" />
        </div>
        <p role="status">
          Form duplicated. Save the publishable key before you leave. You won’t see it again.
        </p>
        <code className="code">{state.created.key}</code>
        <div className="actions">
          <CopyButton label="Copy key" value={state.created.key} />
        </div>
        <p>Set the new form to Live before you test it.</p>
        <div className="actions">
          <Button asChild>
            <a href={`/forms/${state.created.id}`}>
              Open form
              <ArrowRight size={15} />
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={`/forms/${state.created.id}/connect`}>
              <Plug size={15} />
              Connect website
            </a>
          </Button>
        </div>
      </section>
    );
  return (
    <form onSubmit={submit} className="form" aria-busy={pending}>
      <p>
        The draft keeps the fields and allowed websites. Enquiries, alerts, webhooks and routing stay with the
        original form.
      </p>
      <Label className="field">
        <span>New form name</span>
        <Input
          name="name"
          defaultValue={`${name.slice(0, 95)} copy`}
          required
          minLength={2}
          maxLength={100}
          disabled={!verified || pending}
        />
      </Label>
      {!verified && (
        <Alert variant="destructive">
          <p>
            Verify your email in <a href="/settings">Settings</a> first.
          </p>
        </Alert>
      )}
      {state.error && <Alert variant="destructive">{state.error}</Alert>}
      <div className="actions">
        <Button disabled={!verified || pending}>{pending ? "Duplicating…" : "Create draft copy"}</Button>
      </div>
    </form>
  );
}
