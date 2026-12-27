"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { useConfirm } from "@/components/ui-providers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { addSubmissionNote, deleteSubmission, updateSubmission } from "@/lib/actions/submissions";
import { LEAD_STATUSES, statusLabel } from "@/lib/leads";

/**
 * React empties a form once its action is done. The selects would then show their first option
 * instead of what was chosen, and the next save would send it. Sent from here, the form stays as it is.
 */
function keepingFields(action: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
}

type SubmissionControlsProps = {
  id: string;
  status: string;
  assigneeId: string | null;
  followUpAt: string | null;
  read: boolean;
  updatedAt: string;
  members: { id: string; name: string }[];
  /** Filled when nothing else on the screen is. */
  primary: boolean;
};

export function SubmissionControls({ id, status, assigneeId, followUpAt, read, updatedAt, members, primary }: SubmissionControlsProps) {
  const [state, action, pending] = useActionState(updateSubmission.bind(null, id), {});
  const [draftStatus, setStatus] = useState(status);
  const [draftAssignee, setAssignee] = useState(assigneeId ?? "");
  const [draftFollowUp, setFollowUp] = useState(followUpAt?.slice(0, 10) ?? "");
  const [unread, setUnread] = useState(!read);
  const [loadedVersion, setLoadedVersion] = useState(updatedAt);
  const [dirty, setDirty] = useState(false);
  const former = Boolean(assigneeId) && !members.some(member => member.id === assigneeId);

  useEffect(() => {
    if (!state.success || !state.updatedAt) return;
    setLoadedVersion(state.updatedAt);
    setDirty(false);
    toast(state.success);
  }, [state]);

  return (
    <form action={action} onSubmit={keepingFields(action)} className="lead-update" aria-busy={pending}>
      <input type="hidden" name="updatedAt" value={loadedVersion} />
      <fieldset disabled={pending}>
        <Label className="field">
          <span>Status</span>
          <NativeSelect aria-label="Status" name="status" value={draftStatus} onChange={event => { setStatus(event.target.value); setDirty(true); }}>
            {LEAD_STATUSES.map(value => <NativeSelectOption value={value} key={value}>{statusLabel(value)}</NativeSelectOption>)}
          </NativeSelect>
        </Label>
        <Label className="field">
          <span>Assigned to</span>
          <NativeSelect aria-label="Assigned to" name="assigneeId" value={draftAssignee} onChange={event => { setAssignee(event.target.value); setDirty(true); }}>
            <NativeSelectOption value="">Unassigned</NativeSelectOption>
            {former && <NativeSelectOption value={assigneeId!}>Former team member</NativeSelectOption>}
            {members.map(member => <NativeSelectOption key={member.id} value={member.id}>{member.name}</NativeSelectOption>)}
          </NativeSelect>
        </Label>
        <Label className="field">
          <span>Follow up</span>
          <Input
            aria-describedby="enquiry-follow-up-hint"
            type="date"
            name="followUpAt"
            value={draftFollowUp}
            onChange={event => { setFollowUp(event.target.value); setDirty(true); }}
          />
        </Label>
        <small id="enquiry-follow-up-hint" className="lead-hint">Dates use UTC. Leave blank to clear the follow-up.</small>
        <Label className="check lead-hint">
          <Checkbox name="unread" checked={unread} onCheckedChange={checked => { setUnread(checked === true); setDirty(true); }} />
          <span>Mark unread</span>
        </Label>
        <div className="actions lead-hint">
          <Button variant={primary ? "default" : "outline"}>
            <span className="button-label">
              <span aria-hidden="true" className="button-label-size">Save changes</span>
              <span>{pending ? "Saving..." : "Save changes"}</span>
            </span>
          </Button>
          <small role="status">{dirty && !pending ? "Not saved yet" : ""}</small>
        </div>
      </fieldset>
      {state.error && !pending && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
    </form>
  );
}

export function SubmissionNoteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(addSubmissionNote.bind(null, id), {});
  const [body, setBody] = useState("");
  useEffect(() => {
    if (state.success) setBody("");
  }, [state]);

  return (
    <form action={action} onSubmit={keepingFields(action)} className="form lead-note" aria-busy={pending}>
      <Label className="field">
        <span>Add note</span>
        <Textarea name="body" rows={2} required maxLength={5000} readOnly={pending} value={body} onChange={event => setBody(event.target.value)} />
        <small>Only people in your workspace see notes.</small>
      </Label>
      {state.error && !pending && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="actions">
        <Button variant="outline" disabled={pending}>
          <span className="button-label">
            <span aria-hidden="true" className="button-label-size">Add note</span>
            <span aria-hidden="true" className="button-label-size">Adding...</span>
            <span>{pending ? "Adding..." : "Add note"}</span>
          </span>
        </Button>
        <span className="sr-only" role="status">{state.success && !body && !pending ? state.success : ""}</span>
      </div>
    </form>
  );
}

export function DeleteSubmissionButton({ id }: { id: string }) {
  const confirm = useConfirm();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!await confirm({ text: "Delete this enquiry? The enquiry and its notes are deleted permanently.", yes: "Delete enquiry", danger: true })) return;
    setError("");
    setPending(true);
    try {
      await deleteSubmission(id);
      toast("Enquiry deleted.");
      router.push("/submissions");
      router.refresh();
    } catch {
      setError("Could not delete. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="lead-delete">
      <Button variant="ghost" type="button" className="danger" disabled={pending} aria-busy={pending} onClick={remove}>
        <Trash2 size={15} aria-hidden="true" />
        <span className="button-label">
          <span aria-hidden="true" className="button-label-size">Delete enquiry</span>
          <span>{pending ? "Deleting..." : "Delete enquiry"}</span>
        </span>
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
