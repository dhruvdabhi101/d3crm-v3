"use client";

import { Plus } from "lucide-react";
import { useActionState, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { createClient, type OrganizationActionState } from "@/lib/actions/organization";

/** The button that starts a new client, and the side panel it opens. */
export function ClientWorkspaceForm() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button>
          <Plus size={15} aria-hidden="true" />
          New client
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>New client</SheetTitle>
        </SheetHeader>
        <div className="sheet-body">
          <SheetDescription>
            Each client gets a separate workspace for forms and enquiries. You will be its owner.
          </SheetDescription>
          <ClientFields onCreated={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ClientFields({ onCreated }: { onCreated: () => void }) {
  // Controlled, so that what was typed is still there when the server says no.
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [state, action, pending] = useActionState(async (previous: OrganizationActionState, data: FormData) => {
    const result = await createClient(previous, data);
    // Said here, because the panel may be gone by the time the new list is drawn.
    if (result.success) {
      toast(result.success);
      onCreated();
    }
    return result;
  }, {});

  return (
    <form action={action} className="form">
      <Label className="field">
        <span>Client name</span>
        <Input name="name" required minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)} />
      </Label>
      <Label className="field">
        <span>Website (optional)</span>
        <Input name="website" type="url" maxLength={2048} placeholder="https://client.com" value={website} onChange={event => setWebsite(event.target.value)} />
      </Label>
      {state.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="actions">
        <Button disabled={pending}>{pending ? "Creating…" : "Create client workspace"}</Button>
      </div>
    </form>
  );
}
