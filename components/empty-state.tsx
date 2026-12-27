import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import { Empty } from "@/components/page";

/** The same as Empty, for places that hand over a ready-made action. */
export function EmptyState({ title, description, icon = Inbox, action }: { title: string; description: string; icon?: LucideIcon; action?: React.ReactNode }) {
  return <Empty icon={icon} title={title} hint={description}>{action}</Empty>;
}
