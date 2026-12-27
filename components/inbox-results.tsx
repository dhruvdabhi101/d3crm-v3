"use client";

import { CalendarDays, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import type { LeadStatus } from "@prisma/client";
import type { Due } from "@/app/(app)/submissions/words";
import { LeadStatusIcon } from "@/components/lead-status";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import type { SubmissionState } from "@/lib/actions/submissions";
import { requestBulkUpdate } from "@/lib/bulk-update-request";
import { LEAD_STATUSES, statusLabel } from "@/lib/leads";

export type InboxLead = {
  id: string;
  updatedAt: string;
  status: LeadStatus;
  read: boolean;
  name: string;
  words: string;
  formName: string;
  assigneeName: string | null;
  due: Due | null;
  createdAt: string;
  received: string;
};
type Member = { id: string; name: string };
type Version = { id: string; updatedAt: string };

/** Saves through the same request from the bar, the select on a card and a dragged card. */
function useLeadUpdate(unsure: string) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const saving = useRef(false);

  async function save(data: FormData, done?: string) {
    if (saving.current) return false;
    saving.current = true;
    setPending(true);
    setError("");
    try {
      const result: SubmissionState = await requestBulkUpdate(data);
      if (result.error) setError(result.error);
      if (!result.success) return false;
      toast(done ?? result.success);
      router.refresh();
      return true;
    } catch {
      setError(unsure);
      return false;
    } finally {
      saving.current = false;
      setPending(false);
    }
  }
  return { save, error, pending };
}

function Problem({ children }: { children: string }) {
  return (
    <Alert variant="destructive" className="inbox-problem">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

export function InboxResults({ leads, members, canWrite }: { leads: InboxLead[]; members: Member[]; canWrite: boolean }) {
  const [selection, setSelection] = useState<Version[]>([]);
  const [pending, setPending] = useState(false);
  // A row that changed since it was ticked is no longer the one that was chosen.
  const selected = selection.filter(item => leads.some(lead => lead.id === item.id && lead.updatedAt === item.updatedAt));
  const all = selected.length > 0 && selected.length === leads.length;

  function tick({ id, updatedAt }: InboxLead, checked: boolean) {
    setSelection(previous => {
      const others = previous.filter(item => item.id !== id);
      return checked ? [...others, { id, updatedAt }] : others;
    });
  }

  return (
    <>
      <div className="inbox-list" data-ticks={canWrite || undefined}>
        <div className="inbox-list-head">
          {canWrite && (
            <Checkbox
              aria-label="Select all enquiries on this page"
              disabled={pending}
              checked={all || (selected.length > 0 && "indeterminate")}
              onCheckedChange={checked => setSelection(checked === true ? leads.map(({ id, updatedAt }) => ({ id, updatedAt })) : [])}
            />
          )}
          <div className="inbox-line" aria-hidden="true">
            <span className="inbox-what">Enquiry</span>
            <span className="inbox-status">Status</span>
            <span className="inbox-form">Form</span>
            <span className="inbox-assignee">Assigned to</span>
            <span className="inbox-due">Follow-up, UTC</span>
            <span className="inbox-received">Received, UTC</span>
          </div>
        </div>
        <ul aria-label="Enquiries">
          {leads.map(lead => {
            const ticked = selected.some(item => item.id === lead.id);
            return (
              <li className="inbox-list-row" key={lead.id} data-ticked={ticked || undefined} data-unread={!lead.read || undefined}>
                {canWrite && (
                  <Checkbox
                    aria-label={`Select enquiry ${lead.name}`}
                    checked={ticked}
                    disabled={pending}
                    onCheckedChange={checked => tick(lead, checked === true)}
                  />
                )}
                <InboxLine lead={lead} />
              </li>
            );
          })}
        </ul>
      </div>
      {canWrite && selected.length > 0 && (
        <BulkBar selected={selected} members={members} onPending={setPending} onDone={() => setSelection([])} />
      )}
    </>
  );
}

function InboxLine({ lead }: { lead: InboxLead }) {
  return (
    <Link className="inbox-line" href={`/submissions/${lead.id}`}>
      <span className="inbox-what">
        <strong>{lead.name}</strong>
        {!lead.read && (
          <span className="unread" title="Unread">
            <span className="sr-only">Unread</span>
          </span>
        )}
        <span className="inbox-words">
          {/* On a phone the status has no column of its own. */}
          <span className="inbox-state" aria-hidden="true">{statusLabel(lead.status)} · </span>
          {lead.words}
        </span>
      </span>
      <span className="inbox-status stage">
        <LeadStatusIcon status={lead.status} />
        <span>{statusLabel(lead.status)}</span>
      </span>
      <span className="inbox-form" title={lead.formName}>{lead.formName}</span>
      <span className="inbox-assignee" title={lead.assigneeName ?? undefined} data-none={lead.assigneeName ? undefined : ""}>
        {lead.assigneeName ?? "Unassigned"}
      </span>
      <span className="inbox-due">
        {lead.due && (
          <>
            <CalendarDays size={12} aria-hidden="true" />
            <span className="sr-only">Follow up </span>
            <time dateTime={lead.due.day} className={lead.due.late ? "danger" : undefined}>{lead.due.label}</time>
          </>
        )}
      </span>
      <time className="inbox-received" dateTime={lead.createdAt} title={lead.createdAt}>{lead.received}</time>
    </Link>
  );
}

type BulkBarProps = { selected: Version[]; members: Member[]; onPending: (pending: boolean) => void; onDone: () => void };

/** Changes one thing about every ticked enquiry. */
function BulkBar({ selected, members, onPending, onDone }: BulkBarProps) {
  const [kind, setKind] = useState("status");
  const [value, setValue] = useState("CONTACTED");
  const { save, error, pending } = useLeadUpdate("Could not confirm the update. Reload the inbox before trying again.");
  const change = { kind, value: kind === "read" ? value === "read" : kind === "assignee" ? value || null : value };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onPending(true);
    const saved = await save(data);
    onPending(false);
    if (saved) onDone();
  }
  function choose(next: string) {
    setKind(next);
    setValue(next === "status" ? "CONTACTED" : next === "read" ? "read" : "");
  }

  return (
    <form className="bulk" onSubmit={submit} aria-busy={pending} aria-label="Bulk enquiry updates">
      <input type="hidden" name="payload" value={JSON.stringify({ items: selected, change })} />
      <fieldset disabled={pending}>
        <span className="bulk-count" aria-live="polite">{selected.length} selected</span>
        <Label className="field">
          <span className="sr-only">Update</span>
          <NativeSelect aria-label="Bulk update field" value={kind} onChange={event => choose(event.target.value)}>
            <NativeSelectOption value="status">Status</NativeSelectOption>
            <NativeSelectOption value="assignee">Assignee</NativeSelectOption>
            <NativeSelectOption value="read">Read or unread</NativeSelectOption>
            <NativeSelectOption value="followup">Follow-up date</NativeSelectOption>
          </NativeSelect>
        </Label>
        <Label className="field">
          <span className="sr-only">{kind === "followup" ? "Date (UTC)" : "Value"}</span>
          {kind === "followup" ? (
            <Input
              type="date"
              aria-label="Bulk follow-up date"
              title="Dates use UTC. Leave blank to clear the follow-up."
              value={value}
              onChange={event => setValue(event.target.value)}
            />
          ) : (
            <NativeSelect aria-label="Bulk update value" value={value} onChange={event => setValue(event.target.value)}>
              {kind === "status" && LEAD_STATUSES.map(status => <NativeSelectOption key={status} value={status}>{statusLabel(status)}</NativeSelectOption>)}
              {kind === "read" && (
                <>
                  <NativeSelectOption value="read">Read</NativeSelectOption>
                  <NativeSelectOption value="unread">Unread</NativeSelectOption>
                </>
              )}
              {kind === "assignee" && (
                <>
                  <NativeSelectOption value="">Unassigned</NativeSelectOption>
                  {members.map(member => <NativeSelectOption key={member.id} value={member.id}>{member.name}</NativeSelectOption>)}
                </>
              )}
            </NativeSelect>
          )}
        </Label>
        <Button>{pending ? "Saving..." : kind === "followup" && !value ? "Clear date" : "Apply"}</Button>
        <Button variant="ghost" size="icon" type="button" aria-label="Clear selection" title="Clear selection" onClick={onDone}>
          <X size={16} aria-hidden="true" />
        </Button>
      </fieldset>
      {kind === "followup" && <small>Dates use UTC. Leave blank to clear the follow-up.</small>}
      {error && <Problem>{error}</Problem>}
    </form>
  );
}

const movePayload = ({ id, updatedAt }: Version, status: string) =>
  JSON.stringify({ items: [{ id, updatedAt }], change: { kind: "status", value: status } });

/** Cards can be dragged to another column. The select on each card does the same without a mouse. */
export function PipelineBoard({ children, canWrite }: { children: ReactNode; canWrite: boolean }) {
  const dragged = useRef<HTMLElement | null>(null);
  const target = useRef<HTMLElement | null>(null);
  const { save, error, pending } = useLeadUpdate("Could not confirm the move. Reload the inbox before trying again.");

  const cardOf = (event: DragEvent) => (event.target as Element).closest<HTMLElement>("[data-lead]");
  const stageOf = (event: DragEvent) => (event.target as Element).closest<HTMLElement>("[data-stage]");

  // The columns come from the server, so the marks are set on them and not through state.
  function aim(stage: HTMLElement | null) {
    if (target.current === stage) return;
    if (target.current) delete target.current.dataset.over;
    if (stage) stage.dataset.over = "";
    target.current = stage;
  }

  function start(event: DragEvent) {
    const card = cardOf(event);
    if (!card || pending) return event.preventDefault();
    dragged.current = card;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", card.dataset.name ?? "");
    card.dataset.dragged = "";
  }
  function end() {
    if (dragged.current) delete dragged.current.dataset.dragged;
    dragged.current = null;
    aim(null);
  }
  function over(event: DragEvent) {
    if (!dragged.current) return;
    const stage = stageOf(event);
    aim(stage);
    if (stage) event.preventDefault();
  }
  function drop(event: DragEvent) {
    const card = dragged.current;
    const stage = stageOf(event)?.dataset.stage;
    end();
    if (!card || !stage) return;
    event.preventDefault();
    const { lead, version, status, name } = card.dataset;
    if (stage === status) return;
    const data = new FormData();
    data.set("payload", movePayload({ id: lead!, updatedAt: version! }, stage));
    save(data, `${name} moved to ${statusLabel(stage)}.`);
  }

  return (
    <>
      {error && <Problem>{error}</Problem>}
      <div
        className="board inbox-board"
        role="group"
        aria-label="Enquiry pipeline"
        aria-busy={pending}
        onDragStart={canWrite ? start : undefined}
        onDragOver={over}
        onDragEnd={end}
        onDrop={drop}
      >
        {children}
      </div>
    </>
  );
}

export function PipelineMove({ lead }: { lead: InboxLead }) {
  const [status, setStatus] = useState<string>(lead.status);
  const { save, error, pending } = useLeadUpdate("Could not confirm the move. Reload the inbox before trying again.");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save(new FormData(event.currentTarget), `${lead.name} moved to ${statusLabel(status)}.`);
  }

  return (
    <form onSubmit={submit} className="pipeline-move" aria-busy={pending}>
      <input type="hidden" name="payload" value={movePayload(lead, status)} />
      <NativeSelect aria-label={`Status for ${lead.name}`} value={status} disabled={pending} onChange={event => setStatus(event.target.value)}>
        {LEAD_STATUSES.map(value => <NativeSelectOption key={value} value={value}>{statusLabel(value)}</NativeSelectOption>)}
      </NativeSelect>
      {status !== lead.status && (
        <Button variant="outline" aria-label="Move enquiry" disabled={pending}>{pending ? "Moving..." : "Move"}</Button>
      )}
      {error && <Problem>{error}</Problem>}
    </form>
  );
}
