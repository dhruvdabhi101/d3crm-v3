"use client";

import { CalendarX2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { updateFollowUp } from "@/lib/actions/follow-ups";

/** Moves one follow-up to another day, or takes it off the list, without leaving the row. */
export function FollowUpControls({ id, name, date, updatedAt }: { id: string; name: string; date: string; updatedAt: string }) {
  const [draftDate, setDraftDate] = useState(date);
  const [savedDate, setSavedDate] = useState(date);
  const [loadedVersion, setLoadedVersion] = useState(updatedAt);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const saving = useRef(false);
  const dirty = draftDate !== savedDate;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    saving.current = true;
    setPending(true);
    setError("");
    try {
      const result = await updateFollowUp(id, {}, data);
      if (result.error) setError(result.error);
      if (result.success && result.updatedAt) {
        setLoadedVersion(result.updatedAt);
        setSavedDate(draftDate);
        // The row may leave this list once it is saved, so the message must not depend on it.
        toast(`${name}: ${result.success}`);
      }
    } catch {
      setError("Unable to save this follow-up. Please try again.");
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="follow-up-controls" aria-busy={pending}>
      <input type="hidden" name="updatedAt" value={loadedVersion} />
      <Button
        variant="outline"
        type="submit"
        name="intent"
        value="save"
        className="follow-up-save"
        aria-label={pending ? "Saving follow-up date" : "Save follow-up date"}
        disabled={pending || !dirty}
      >
        Save
      </Button>
      <Label className="field">
        <span className="sr-only">Follow-up date (UTC)</span>
        <Input
          name="followUpAt"
          type="date"
          value={draftDate}
          onChange={event => setDraftDate(event.target.value)}
          readOnly={pending}
          aria-label="Follow-up date (UTC)"
        />
      </Label>
      <Button variant="ghost" size="icon" type="submit" name="intent" value="clear" aria-label="Clear follow-up" title="Clear follow-up" disabled={pending} formNoValidate>
        <CalendarX2 size={16} aria-hidden="true" />
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </form>
  );
}
