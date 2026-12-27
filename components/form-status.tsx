"use client";
import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { updateFormStatus } from "@/lib/actions/forms";
import { toast } from "@/components/ui/toast";
export function FormStatusControl({ id, status }: { id: string; status: string }) {
  const [value, setValue] = useState(status);
  const [state, action, pending] = useActionState(async (_: { error?: string }, data: FormData) => {
    try {
      const result = await updateFormStatus({}, data);
      if (result.success) toast(result.success);
      return result;
    } catch {
      return { error: "Could not save availability. Check your connection and try again." };
    }
  }, {});
  return (
    <form action={action} className="form">
      <input type="hidden" name="id" value={id} />
      <div className="form-availability">
        <Label className="field">
          <span>Availability</span>
          <NativeSelect name="status" value={value} onChange={(e) => setValue(e.target.value)}>
            <option value="LIVE">Live</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </NativeSelect>
        </Label>
        <Button variant="outline" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
      {state.error && <Alert variant="destructive">{state.error}</Alert>}
    </form>
  );
}
