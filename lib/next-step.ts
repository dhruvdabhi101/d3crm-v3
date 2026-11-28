import type { LeadStatus } from "@prisma/client";
import { ACTIVE_FOLLOW_UP_STATUSES } from "./follow-up-filters.ts";

export type ClosedStatus = "WON" | "LOST" | "SPAM";

export type NextStep =
  | { kind: "reply" }
  | { kind: "overdue"; dueOn: string }
  | { kind: "due-today" }
  | { kind: "waiting"; dueOn: string }
  | { kind: "schedule" }
  | { kind: "closed"; status: ClosedStatus };

const CLOSED_STATUSES: readonly LeadStatus[] = ["WON", "LOST", "SPAM"];
const DAY = 86400_000;

function isClosed(status: LeadStatus): status is ClosedStatus {
  return CLOSED_STATUSES.includes(status);
}

export function nextStep(lead: { status: LeadStatus; followUpAt: Date | null }, now: Date): NextStep {
  if (isClosed(lead.status)) return { kind: "closed", status: lead.status };
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`);
  const { followUpAt } = lead;
  const due = followUpAt && (ACTIVE_FOLLOW_UP_STATUSES as readonly LeadStatus[]).includes(lead.status) ? followUpAt : null;
  if (due && due.getTime() < today) return { kind: "overdue", dueOn: due.toISOString().slice(0, 10) };
  if (due && due.getTime() < today + DAY) return { kind: "due-today" };
  if (lead.status === "NEW") return { kind: "reply" };
  if (due) return { kind: "waiting", dueOn: due.toISOString().slice(0, 10) };
  return { kind: "schedule" };
}
