"use client";

import { useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { openBilling } from "@/lib/actions/billing";

export function BillingControls({ portal, workspaceId }: { portal: boolean; workspaceId: string }) {
  const [state, action, pending] = useActionState(openBilling, {});
  return (
    <form action={action} className="billing-form">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      {portal && <input type="hidden" name="portal" value="on" />}
      <Button variant={portal ? "outline" : "default"} disabled={pending}>
        {pending ? "Opening…" : portal ? "Manage subscription" : "Upgrade to Pro"}
      </Button>
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
    </form>
  );
}
