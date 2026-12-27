import { Badge } from "@/components/ui/badge";

/** Whether a form takes enquiries. */
export function StatusPill({ status }: { status: string }) {
  const word = status.charAt(0) + status.slice(1).toLowerCase();
  return <Badge tone={status === "LIVE" ? "good" : undefined} data-status={status.toLowerCase()}>{word}</Badge>;
}
