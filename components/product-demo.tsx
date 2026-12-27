"use client";

import { ArrowRight, CalendarDays, Columns3, Inbox, LayoutDashboard, List, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useRef, useState } from "react";
import { Brand } from "@/components/brand";
import { LeadStatus, LeadStatusIcon } from "@/components/lead-status";
import { Empty, Group, Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { WeeklyActivity } from "@/components/weekly-activity";
import { type DemoLead, demoLeads, demoWeek } from "@/lib/demo";
import { statusLabel } from "@/lib/leads";

type View = "overview" | "inbox" | "followups";

const STAGES = ["NEW", "CONTACTED", "QUALIFIED", "WON"] as const;
const PEOPLE = ["Unassigned", "Alex", "Jamie"];
const VIEWS: { id: View; title: string; icon: typeof Inbox }[] = [
  { id: "overview", title: "Overview", icon: LayoutDashboard },
  { id: "inbox", title: "Inbox", icon: Inbox },
  { id: "followups", title: "Follow-ups", icon: CalendarDays },
];
const shortDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });

/** The workspace with made-up enquiries. Every change stays in this page and is gone after a reload. */
export function ProductDemo({ today }: { today: string }) {
  const [leads, setLeads] = useState(() => demoLeads(today));
  const [view, setView] = useState<View>("inbox");
  const [layout, setLayout] = useState("list");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const selected = leads.find(lead => lead.id === selectedId);
  const unread = leads.filter(lead => !lead.read).length;
  const found = leads.filter(lead => (!status || lead.status === status) && `${lead.name} ${lead.company} ${lead.message} ${lead.email}`.toLowerCase().includes(query.trim().toLowerCase()));
  const planned = leads.filter(lead => lead.followUp && lead.status !== "WON").sort((a, b) => a.followUp.localeCompare(b.followUp));
  const overdue = planned.filter(lead => lead.followUp < today);
  const dueToday = planned.filter(lead => lead.followUp === today);

  const update = (id: number, values: Partial<DemoLead>) => setLeads(current => current.map(lead => lead.id === id ? { ...lead, ...values } : lead));
  function open(lead: DemoLead) {
    opener.current = document.activeElement as HTMLElement | null;
    setSelectedId(lead.id);
    update(lead.id, { read: true });
  }
  /** Back to the name that was pressed. A card that changed its column is a new one. */
  function returnFocus() {
    const before = opener.current;
    (before?.isConnected ? before : document.querySelector<HTMLElement>(`[data-lead="${before?.dataset.lead}"]`))?.focus();
  }
  function reset() {
    setLeads(demoLeads(today));
    setQuery("");
    setStatus("");
  }

  const due = (lead: DemoLead) => (
    <time dateTime={lead.followUp} className={lead.followUp < today ? "danger" : undefined}>
      {lead.followUp < today ? `Overdue, ${shortDay(lead.followUp)}` : lead.followUp === today ? "Today" : shortDay(lead.followUp)}
    </time>
  );
  const line = (lead: DemoLead, end: ReactNode) => (
    <LeadLine key={lead.id} lead={lead} onOpen={() => open(lead)}>{end}</LeadLine>
  );
  const tabs = (size: number) => VIEWS.map(({ id, title, icon: Icon }) => (
    <button type="button" key={id} aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
      <Icon size={size} strokeWidth={1.75} aria-hidden="true" />
      {title}
      {id === "inbox" && size === 16 && unread > 0 && <span className="demo-count" aria-label={`${unread} unread`}>{unread}</span>}
    </button>
  ));
  const resetButton = <Button variant="outline" onClick={reset}><RotateCcw size={14} aria-hidden="true" />Reset demo</Button>;

  return (
    <div className="desk">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="rail" aria-label="Demo workspace">
        <Brand href="/" />
        <p className="demo-workspace">Fieldwork Studio<small>Sample workspace</small></p>
        <nav aria-label="Demo navigation">{tabs(16)}</nav>
        <footer>
          <Link className="btn primary demo-start" href="/sign-up">Create workspace</Link>
          <Link href="/">Back to d3CRM</Link>
        </footer>
      </aside>
      <nav className="dock" aria-label="Demo pages">
        {tabs(20)}
        <Link href="/sign-up"><ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" />Sign up</Link>
      </nav>

      <main id="main-content">
        <p className="notice demo-notice">This is a demo with made-up enquiries. Change what you like: nothing is saved or sent. <Link href="/">Back to d3CRM</Link></p>

        {view === "overview" && (
          <Page title="Overview" actions={resetButton}>
            <section className="priorities" aria-label="Demo statistics">
              {[
                { label: "Overdue", value: overdue.length, to: "followups" as const, attention: overdue.length > 0 },
                { label: "Due today", value: dueToday.length, to: "followups" as const },
                { label: "Unread enquiries", value: unread, to: "inbox" as const },
              ].map(({ label, value, to, attention }) => (
                <button type="button" className="stat-card" key={label} data-attention={attention} onClick={() => setView(to)}>
                  <span className="muted">{label}</span>
                  <strong className="metric">{value}</strong>
                </button>
              ))}
            </section>
            <Group title="Next follow-ups" hint={planned.length ? undefined : "Nothing is planned. Open an enquiry to set the date of its next step."}>
              {planned.slice(0, 4).map(lead => line(lead, due(lead)))}
            </Group>
            <Group title="Latest enquiries" count={leads.length} action={<Button variant="ghost" onClick={() => setView("inbox")}>View inbox</Button>}>
              {leads.slice(0, 5).map(lead => line(lead, lead.read ? <span>{lead.assignee}</span> : <span className="unread">Unread</span>))}
            </Group>
            <WeeklyActivity demo days={demoWeek(today)} total={leads.length} won={leads.filter(lead => lead.status === "WON").length} />
          </Page>
        )}

        {view === "inbox" && (
          <Page
            title="Inbox"
            count={`${unread} unread`}
            actions={
              <ToggleGroup type="single" value={layout} onValueChange={value => { if (value) setLayout(value); }} aria-label="Inbox layout">
                <ToggleGroupItem value="list"><List size={14} aria-hidden="true" />List</ToggleGroupItem>
                <ToggleGroupItem value="board"><Columns3 size={14} aria-hidden="true" />Pipeline</ToggleGroupItem>
              </ToggleGroup>
            }
          >
            <div className="toolbar demo-tools">
              <Input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search enquiries" aria-label="Search demo enquiries" />
              <NativeSelect value={status} onChange={event => setStatus(event.target.value)} aria-label="Filter by status">
                <NativeSelectOption value="">All statuses</NativeSelectOption>
                {STAGES.map(stage => <NativeSelectOption key={stage} value={stage}>{statusLabel(stage)}</NativeSelectOption>)}
              </NativeSelect>
              <span className="muted" role="status">{found.length} {found.length === 1 ? "enquiry" : "enquiries"}</span>
              {resetButton}
            </div>
            {!found.length ? (
              <Empty icon={Search} title="No matching enquiries" hint="Try another name or word, or look at every status.">
                <Button variant="outline" onClick={() => { setQuery(""); setStatus(""); }}>Clear search</Button>
              </Empty>
            ) : layout === "list" ? (
              <div className="demo-inbox">
                {found.map(lead => line(lead, (
                  <>
                    <span className="demo-form">{lead.form}</span>
                    <span className="demo-owner">{lead.assignee}</span>
                    <LeadStatus status={lead.status} />
                  </>
                )))}
              </div>
            ) : (
              <div className="board">
                {STAGES.filter(stage => !status || stage === status).map(stage => {
                  const cards = found.filter(lead => lead.status === stage);
                  return (
                    <section key={stage} aria-label={statusLabel(stage)}>
                      <header><LeadStatus status={stage} /><span className="count">{cards.length}</span></header>
                      {cards.map(lead => (
                        <article className="card" key={lead.id}>
                          <button type="button" className="open" data-lead={lead.id} onClick={() => open(lead)}>{lead.name}</button>
                          <small>{lead.company}</small>
                          <p className="demo-says">{lead.message}</p>
                          <NativeSelect aria-label={`Status for ${lead.name}`} value={lead.status} onChange={event => update(lead.id, { status: event.target.value as DemoLead["status"] })}>
                            {STAGES.map(value => <NativeSelectOption key={value} value={value}>{statusLabel(value)}</NativeSelectOption>)}
                          </NativeSelect>
                        </article>
                      ))}
                      {!cards.length && <p className="none">No enquiries</p>}
                    </section>
                  );
                })}
              </div>
            )}
          </Page>
        )}

        {view === "followups" && (
          <Page title="Follow-ups" count={planned.length} actions={resetButton}>
            {planned.length ? (
              [
                { title: "Overdue", rows: overdue },
                { title: "Today", rows: dueToday },
                { title: "Upcoming", rows: planned.filter(lead => lead.followUp > today) },
              ].filter(({ rows }) => rows.length).map(({ title, rows }) => (
                <Group key={title} title={title} count={rows.length}>
                  {rows.map(lead => line(lead, (
                    <FollowUpDate key={lead.followUp} lead={lead} onChange={followUp => update(lead.id, { followUp })} />
                  )))}
                </Group>
              ))
            ) : (
              <Empty icon={CalendarDays} title="No follow-ups planned" hint="Open an enquiry and choose the date of its next step.">
                <Button variant="outline" onClick={() => setView("inbox")}>Open the inbox</Button>
              </Empty>
            )}
          </Page>
        )}
      </main>

      <Sheet open={selectedId !== null} onOpenChange={next => { if (!next) setSelectedId(null); }}>
        <SheetContent onCloseAutoFocus={event => { event.preventDefault(); returnFocus(); }}>
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription className="sr-only">Read the message, change its status and plan a follow-up.</SheetDescription>
              </SheetHeader>
              <div className="sheet-body">
                <div className="demo-message">
                  <small>{selected.company} · {selected.email}</small>
                  <p>{selected.message}</p>
                  <small>Sent with the form “{selected.form}”</small>
                </div>
                <div className="form">
                  <div className="fields">
                    <Label className="field">
                      <span>Status</span>
                      <NativeSelect aria-label="Status" value={selected.status} onChange={event => update(selected.id, { status: event.target.value as DemoLead["status"] })}>
                        {STAGES.map(stage => <NativeSelectOption key={stage} value={stage}>{statusLabel(stage)}</NativeSelectOption>)}
                      </NativeSelect>
                    </Label>
                    <Label className="field">
                      <span>Assigned to</span>
                      <NativeSelect aria-label="Assigned to" value={selected.assignee} onChange={event => update(selected.id, { assignee: event.target.value })}>
                        {PEOPLE.map(name => <NativeSelectOption key={name}>{name}</NativeSelectOption>)}
                      </NativeSelect>
                    </Label>
                  </div>
                  <Label className="field">
                    <span>Follow-up date</span>
                    <Input type="date" value={selected.followUp} onChange={event => update(selected.id, { followUp: event.target.value })} />
                  </Label>
                  <div className="actions"><Button onClick={() => setSelectedId(null)}>Done</Button></div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** The row moves to another group with its date, so the date counts once it is finished. */
function FollowUpDate({ lead, onChange }: { lead: DemoLead; onChange: (day: string) => void }) {
  const [draft, setDraft] = useState(lead.followUp);
  function finish(input: HTMLInputElement) {
    if (input.validity.badInput || !draft) setDraft(lead.followUp);
    else if (draft !== lead.followUp) onChange(draft);
  }
  return (
    <Input
      type="date"
      className="demo-date"
      aria-label={`Follow-up for ${lead.name}`}
      value={draft}
      onChange={event => setDraft(event.target.value)}
      onBlur={event => finish(event.currentTarget)}
      onKeyDown={event => {
        if (event.key !== "Enter") return;
        const { ariaLabel } = event.currentTarget;
        finish(event.currentTarget);
        requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[aria-label="${ariaLabel}"]`)?.focus());
      }}
    />
  );
}

function LeadLine({ lead, onOpen, children }: { lead: DemoLead; onOpen: () => void; children: ReactNode }) {
  return (
    <div className="entry" data-unread={lead.read ? undefined : ""}>
      <span className="mark"><LeadStatusIcon status={lead.status} /></span>
      <div className="what">
        <button type="button" data-lead={lead.id} onClick={onOpen}>{lead.name}</button>
        <small>{lead.company} · {lead.message}</small>
      </div>
      <div className="meta">{children}</div>
    </div>
  );
}
