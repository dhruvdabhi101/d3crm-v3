import { Prisma } from "@prisma/client";
import { CalendarDays, Columns3, Inbox, List, Search, SearchX, X } from "lucide-react";
import Link from "next/link";
import { InboxResults, PipelineBoard, PipelineMove, type InboxLead } from "@/components/inbox-results";
import { InboxFilterPanel, InboxViews } from "@/components/inbox-views";
import { LeadStatus } from "@/components/lead-status";
import { Empty, Page, Pager } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { db } from "@/lib/db";
import { inboxFilters, inboxLink, type InboxFilters } from "@/lib/inbox-filters";
import { LEAD_STATUSES, pageNumber, statusLabel } from "@/lib/leads";
import { getCurrentContext } from "@/lib/permissions";
import { dueDay, leadWords, shortDay } from "./words";

export const metadata = { title: "Inbox" };

const PAGE_SIZE = 25;
const QUICK_VIEWS = [
  { value: "", label: "All enquiries" },
  { value: "unread", label: "Unread" },
  { value: "mine", label: "Assigned to me" },
  { value: "unassigned", label: "Unassigned" },
  { value: "overdue", label: "Follow-up due" },
];
/** Said when a quick view alone has nothing in it, which is usually good news. */
const NOTHING: Record<string, { title: string; hint: string }> = {
  unread: { title: "Nothing unread", hint: "New enquiries from your website appear here until someone marks them as read." },
  mine: { title: "Nothing assigned to you", hint: "Open an enquiry and choose yourself under Assigned to. It then appears here." },
  unassigned: { title: "Everything is assigned", hint: "An enquiry that nobody takes care of yet appears here." },
  overdue: { title: "No follow-up is due", hint: "An enquiry appears here on the day of its follow-up." },
};
const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "followup", label: "Follow-up date" },
];

type SubmissionsPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function SubmissionsPage({ searchParams }: SubmissionsPageProps) {
  const { organization, user, membership } = await getCurrentContext();
  const params = await searchParams;
  const filters = inboxFilters(params);
  const { q, status, form: formId, view, sort, layout } = filters;
  const requestedPage = pageNumber(typeof params.page === "string" ? params.page : undefined);
  const canWrite = membership.role !== "VIEWER";
  const canAdmin = ["OWNER", "ADMIN"].includes(membership.role);
  const now = new Date();

  const matched = q ? await db.$queryRaw<{ id: string }[]>`SELECT s.id FROM "Submission" s JOIN "Form" f ON f.id = s."formId" WHERE f."organizationId" = ${organization.id} AND s.data::text ILIKE ${`%${q.replace(/[\\%_]/g, "\\$&")}%`}` : null;
  const where: Prisma.SubmissionWhereInput = {
    form: { organizationId: organization.id },
    ...(formId ? { formId } : {}),
    ...(status ? { status: status as typeof LEAD_STATUSES[number] } : {}),
    ...(matched ? { id: { in: matched.map(row => row.id) } } : {}),
    ...(view === "unread" ? { readAt: null } : view === "mine" ? { assigneeId: user.id } : view === "unassigned" ? { assigneeId: null } : view === "overdue" ? { AND: [{ followUpAt: { lte: now }, status: { in: ["NEW", "CONTACTED", "QUALIFIED"] } }] } : {}),
  };
  const [total, forms, views, members] = await Promise.all([
    db.submission.count({ where }),
    db.form.findMany({ where: { organizationId: organization.id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.savedInboxView.findMany({ where: { organizationId: organization.id, userId: user.id }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
    canWrite ? db.organizationMember.findMany({ where: { organizationId: organization.id, role: { in: ["OWNER", "ADMIN", "MEMBER"] } }, select: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } }) : [],
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pages);

  const include = { form: { select: { name: true } }, assignee: { select: { name: true } } };
  const orderBy: Prisma.SubmissionOrderByWithRelationInput[] = sort === "followup" ? [{ followUpAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }, { id: "asc" }] : [{ createdAt: sort === "oldest" ? "asc" : "desc" }, { id: sort === "oldest" ? "asc" : "desc" }];
  const serialize = (submission: Prisma.SubmissionGetPayload<{ include: typeof include }>): InboxLead => ({
    id: submission.id,
    updatedAt: submission.updatedAt.toISOString(),
    status: submission.status,
    read: Boolean(submission.readAt),
    ...leadWords(submission),
    formName: submission.form.name,
    assigneeName: submission.assignee?.name ?? null,
    due: submission.followUpAt && dueDay(submission.followUpAt, submission.status, now),
    createdAt: submission.createdAt.toISOString(),
    received: shortDay(submission.createdAt, now),
  });
  const submissions = layout === "list" ? (await db.submission.findMany({ where, include, orderBy, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE })).map(serialize) : [];
  const stages = layout === "board" ? await Promise.all(LEAD_STATUSES.filter(value => !status || status === value).map(async value => {
    const stageWhere: Prisma.SubmissionWhereInput = { AND: [where, { status: value }] };
    const [count, rows] = await Promise.all([db.submission.count({ where: stageWhere }), db.submission.findMany({ where: stageWhere, include, orderBy, take: PAGE_SIZE })]);
    return { status: value, count, leads: rows.map(serialize) };
  })) : [];

  const chips = [
    ...(q ? [{ key: "q", label: `Search: ${q}`, reset: "" }] : []),
    ...(status ? [{ key: "status", label: `Status: ${statusLabel(status)}`, reset: "" }] : []),
    ...(formId ? [{ key: "form", label: `Form: ${forms.find(form => form.id === formId)?.name ?? "Unavailable form"}`, reset: "" }] : []),
    ...(sort !== "newest" ? [{ key: "sort", label: sort === "oldest" ? "Oldest first" : "Follow-up date", reset: "newest" }] : []),
  ];
  const narrowed = Boolean(q || status || formId);
  const hasFilters = chips.length > 0 || Boolean(view);
  const resetLink = inboxLink(inboxFilters({ layout }));

  const count = `${total.toLocaleString()}${narrowed || view ? " matching" : ""}`;
  const actions = (
    <>
      <Button asChild variant="outline">
        <Link href={`/follow-ups${formId ? `?form=${encodeURIComponent(formId)}` : ""}`} className="inbox-short" title="Follow-ups">
          <CalendarDays size={15} aria-hidden="true" />
          <span>Follow-ups</span>
        </Link>
      </Button>
      {/* Document navigation keeps layout changes independent of pending router transitions. */}
      <div className="switch" role="group" aria-label="Inbox layout">
        <a href={inboxLink(filters, { layout: "list" })} aria-current={layout === "list" ? "page" : undefined} className="inbox-short" title="List view">
          <List size={15} aria-hidden="true" />
          <span>List</span>
        </a>
        <a href={inboxLink(filters, { layout: "board" })} aria-current={layout === "board" ? "page" : undefined} className="inbox-short" title="Pipeline view">
          <Columns3 size={15} aria-hidden="true" />
          <span>Pipeline</span>
        </a>
      </div>
    </>
  );

  return (
    <Page title="Inbox" count={count} actions={actions}>
      <InboxViews filters={filters} views={views.map(saved => ({ id: saved.id, name: saved.name, filters: inboxFilters(saved.filters) }))}>
        <nav className="inbox-quick-views" aria-label="Quick inbox views">
          {QUICK_VIEWS.map(item => (
            <a key={item.value} href={inboxLink(filters, { view: item.value })} aria-current={view === item.value ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
      </InboxViews>
      {(total > 0 || hasFilters) && (
        <InboxToolbar key={JSON.stringify(filters)} filters={filters} forms={forms} count={chips.length} resetLink={hasFilters ? resetLink : undefined} />
      )}
      {chips.length > 0 && (
        <div className="chips" role="group" aria-label="Active inbox filters">
          {chips.map(chip => (
            <a className="tag" key={chip.key} href={inboxLink(filters, { [chip.key]: chip.reset })} aria-label={`Remove ${chip.label}`} title={`Remove ${chip.label}`}>
              <span>{chip.label}</span>
              <X size={12} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
      {total === 0 ? (
        <NothingHere view={view} narrowed={narrowed} hasForms={forms.length > 0} canAdmin={canAdmin} resetLink={resetLink} />
      ) : layout === "list" ? (
        <>
          <InboxResults key={inboxLink(filters, { page: String(page) })} leads={submissions} members={members.map(member => member.user)} canWrite={canWrite} />
          <Pager page={page} pages={pages} link={next => inboxLink(filters, { page: String(next) })}>
            {`, ${((page - 1) * PAGE_SIZE + 1).toLocaleString()}–${Math.min(page * PAGE_SIZE, total).toLocaleString()} of ${total.toLocaleString()} enquiries`}
          </Pager>
        </>
      ) : (
        <PipelineBoard canWrite={canWrite}>
          {stages.map(stage => (
            <section key={stage.status} data-stage={stage.status} aria-label={`${statusLabel(stage.status)} enquiries`}>
              <header>
                <h2><LeadStatus status={stage.status} /></h2>
                <span className="count">{stage.count.toLocaleString()}</span>
              </header>
              {stage.leads.map(lead => <PipelineCard key={lead.id} lead={lead} canWrite={canWrite} />)}
              {!stage.count && <p className="none">No enquiries</p>}
              {stage.count > PAGE_SIZE && (
                <a className="link board-more" href={inboxLink(filters, { layout: "list", status: stage.status })}>
                  View all {stage.count.toLocaleString()}
                </a>
              )}
            </section>
          ))}
        </PipelineBoard>
      )}
    </Page>
  );
}

type ToolbarProps = { filters: InboxFilters; forms: { id: string; name: string }[]; count: number; resetLink?: string };

function InboxToolbar({ filters, forms, count, resetLink }: ToolbarProps) {
  const { q, status, form, view, sort, layout } = filters;
  return (
    <form className="toolbar inbox-toolbar" method="get">
      <input type="hidden" name="layout" value={layout} />
      {/* The line of views above sets this one. */}
      <input type="hidden" name="view" value={view} />
      <Label className="field inbox-search">
        <span className="sr-only">Search</span>
        <Input name="q" defaultValue={q} placeholder="Search name, email, or message" maxLength={200} />
      </Label>
      {/* On a phone it stands beside the field, on a computer after the filters. Only one of the two is ever shown. */}
      <Button variant="outline" size="icon" type="submit" aria-label="Search" className="inbox-near">
        <Search size={15} aria-hidden="true" />
      </Button>
      <InboxFilterPanel count={count}>
        <Label className="field">
          <span className="sr-only">Status</span>
          <NativeSelect aria-label="Status" name="status" defaultValue={status}>
            <NativeSelectOption value="">All statuses</NativeSelectOption>
            {LEAD_STATUSES.map(value => <NativeSelectOption key={value} value={value}>{statusLabel(value)}</NativeSelectOption>)}
          </NativeSelect>
        </Label>
        <Label className="field">
          <span className="sr-only">Form</span>
          <NativeSelect aria-label="Form" name="form" defaultValue={form}>
            <NativeSelectOption value="">All forms</NativeSelectOption>
            {form && !forms.some(item => item.id === form) && <NativeSelectOption value={form}>Unavailable form</NativeSelectOption>}
            {forms.map(item => <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>)}
          </NativeSelect>
        </Label>
        <Label className="field">
          <span className="sr-only">Sort</span>
          <NativeSelect aria-label="Sort" name="sort" defaultValue={sort}>
            {SORTS.map(item => <NativeSelectOption key={item.value} value={item.value}>{item.label}</NativeSelectOption>)}
          </NativeSelect>
        </Label>
        <Button variant="outline" type="submit" className="inbox-near">Apply</Button>
        <Button variant="outline" type="submit" className="inbox-far">Search</Button>
        {resetLink && (
          <Button asChild variant="ghost">
            <a href={resetLink}>Clear all filters</a>
          </Button>
        )}
      </InboxFilterPanel>
    </form>
  );
}

type NothingHereProps = { view: string; narrowed: boolean; hasForms: boolean; canAdmin: boolean; resetLink: string };

function NothingHere({ view, narrowed, hasForms, canAdmin, resetLink }: NothingHereProps) {
  if (narrowed) return (
    <Empty icon={SearchX} title="No matching enquiries" hint="Try a different search or clear your filters to see the rest of your inbox.">
      <Button asChild variant="outline"><a href={resetLink}>Clear filters</a></Button>
    </Empty>
  );
  if (view) return (
    <Empty icon={Inbox} {...NOTHING[view]}>
      <Button asChild variant="outline"><a href={resetLink}>Show all enquiries</a></Button>
    </Empty>
  );
  return (
    <Empty
      icon={Inbox}
      title="Your inbox is quiet"
      hint={hasForms || !canAdmin ? "Enquiries from your website appear here once a form is connected." : "Create a form and connect it to your website. Its enquiries appear here."}
    >
      {canAdmin && (
        <Button asChild>
          <Link href={hasForms ? "/forms" : "/forms/new"}>{hasForms ? "Connect a form" : "Create form"}</Link>
        </Button>
      )}
    </Empty>
  );
}

function PipelineCard({ lead, canWrite }: { lead: InboxLead; canWrite: boolean }) {
  return (
    <article
      className="card pipeline-lead"
      draggable={canWrite || undefined}
      data-lead={lead.id}
      data-version={lead.updatedAt}
      data-status={lead.status}
      data-name={lead.name}
      data-unread={!lead.read || undefined}
    >
      <Link href={`/submissions/${lead.id}`} draggable={false}>
        {lead.name}
        {!lead.read && (
          <span className="unread" title="Unread">
            <span className="sr-only">Unread</span>
          </span>
        )}
      </Link>
      {lead.words && <p>{lead.words}</p>}
      <small>{lead.formName}, {lead.assigneeName ?? "unassigned"}</small>
      <small className="pipeline-dates">
        <span>Received <time dateTime={lead.createdAt} title={lead.createdAt}>{lead.received}</time></span>
        {lead.due && (
          <time dateTime={lead.due.day} className={lead.due.late ? "danger" : undefined} title="Dates are in UTC">
            {lead.due.late ? lead.due.label : `Follow up ${lead.due.label === "Today" ? "today" : lead.due.label}`}
          </time>
        )}
      </small>
      {canWrite && <PipelineMove key={lead.updatedAt} lead={lead} />}
    </article>
  );
}
