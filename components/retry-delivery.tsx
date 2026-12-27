"use client";
import { useActionState } from "react";
import { RotateCw } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { retryDelivery } from "@/lib/actions/deliveries";
import { toast } from "@/components/ui/toast";
export function RetryDelivery({ id }: { id: string }) {
  const [state, action, pending] = useActionState(async () => {
    try {
      const result = await retryDelivery(id, {});
      if (result.success) toast(result.success);
      return result;
    } catch {
      return { error: "Could not retry delivery. Try again later." };
    }
  }, {});
  return (
    <form action={action} className="actions">
      <Button
        variant="ghost"
        size="icon"
        disabled={pending}
        aria-label="Retry delivery"
        title="Retry delivery"
      >
        <RotateCw size={15} />
      </Button>
      {state.error && <Alert variant="destructive">{state.error}</Alert>}
    </form>
  );
}
