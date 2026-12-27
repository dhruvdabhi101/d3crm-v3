"use client";
import { Alert } from "@/components/ui/alert";

import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import { Button } from "@/components/ui/button";

import { useTransition, useState, type FormEvent } from "react";
import { toast } from "@/components/ui/toast";
import { updateRouting } from "@/lib/actions/forms";

export function FormRouting({
  id,
  updatedAt,
  mode,
  defaultId,
  memberIds,
  minutes,
  members,
}: {
  id: string;
  updatedAt: string;
  mode: string;
  defaultId: string | null;
  memberIds: string[];
  minutes: number | null;
  members: { id: string; name: string }[];
}) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    start(async () => {
      try {
        const reply = await updateRouting(id, {}, data);
        setError(reply.error ?? "");
        if (reply.success) toast(reply.success);
      } catch {
        setError("Could not save routing. Check your connection and try again.");
      }
    });
  }
  const [selected, setSelected] = useState(mode);
  const ids = new Set(members.map((member) => member.id));
  const unavailable = Boolean(defaultId && !ids.has(defaultId)) || memberIds.some((id) => !ids.has(id));

  return (
    <form onSubmit={submit} className="form pad" aria-busy={pending}>
      <input type="hidden" name="updatedAt" value={updatedAt} />
      <div className="fields">
        <Label className="field">
          <span>Assignment</span>
          <NativeSelect
            aria-label="Assignment"
            name="assignmentMode"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            <NativeSelectOption value="NONE">Manual</NativeSelectOption>
            <NativeSelectOption value="DEFAULT">Default assignee</NativeSelectOption>
            <NativeSelectOption value="ROUND_ROBIN">Round robin</NativeSelectOption>
          </NativeSelect>
        </Label>
        {selected === "DEFAULT" && (
          <Label className="field">
            <span>Default assignee</span>
            <NativeSelect
              aria-label="Default assignee"
              name="defaultAssigneeId"
              defaultValue={defaultId && ids.has(defaultId) ? defaultId : ""}
              required
            >
              <NativeSelectOption value="" disabled>
                Choose a member
              </NativeSelectOption>
              {members.map((member) => (
                <NativeSelectOption key={member.id} value={member.id}>
                  {member.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Label>
        )}

        <Label className="field">
          <span>Alert when still unassigned</span>
          <NativeSelect
            aria-label="Alert when still unassigned"
            name="unassignedAlertMinutes"
            aria-describedby="routing-help"
            defaultValue={minutes ?? 0}
          >
            <NativeSelectOption value="0">Off</NativeSelectOption>
            {[15, 30, 60, 120, 240, 1440].map((value) => (
              <NativeSelectOption value={value} key={value}>
                {value < 60
                  ? `${value} minutes`
                  : value === 60
                    ? "1 hour"
                    : value < 1440
                      ? `${value / 60} hours`
                      : "1 day"}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Label>
      </div>
      {selected === "ROUND_ROBIN" && (
        <fieldset>
          <legend>Rotation members</legend>
          {members.map((member) => (
            <Label className="check" key={member.id}>
              <input
                type="checkbox"
                name="assignmentMemberIds"
                value={member.id}
                defaultChecked={memberIds.includes(member.id)}
              />
              {member.name}
            </Label>
          ))}
        </fieldset>
      )}
      {unavailable && (
        <Alert variant="destructive">
          A selected member can no longer edit enquiries. Update the selection.
        </Alert>
      )}
      <small id="routing-help">Alerts go to the email recipients above on the usual delivery schedule.</small>
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="actions">
        <Button variant="outline" disabled={pending}>
          {pending ? "Saving…" : "Save routing"}
        </Button>
      </div>
    </form>
  );
}
