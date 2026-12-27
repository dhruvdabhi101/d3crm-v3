import { FormStatus, Plan, type Form } from "@prisma/client";
import { StatusPill } from "@/components/status-pill";
import { Badge } from "@/components/ui/badge";

type IntakeForm = Pick<Form, "id" | "status" | "legacyFreeIntake">;

// The Free plan accepts enquiries on the oldest live form, with exceptions for existing sites.
export function firstLiveForm(organizationId: string) {
  return {
    select: {
      forms: {
        where: { organizationId, status: FormStatus.LIVE },
        orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }],
        take: 1,
        select: { id: true },
      },
    },
  };
}

export function intakePaused(form: IntakeForm, plan: Plan, firstId?: string) {
  return (
    plan === Plan.FREE && form.status === FormStatus.LIVE && !form.legacyFreeIntake && form.id !== firstId
  );
}

export function Availability({ status, paused }: { status: FormStatus; paused: boolean }) {
  return paused ? <Badge tone="warn">Entries paused</Badge> : <StatusPill status={status} />;
}
