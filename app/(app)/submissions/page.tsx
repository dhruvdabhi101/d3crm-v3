
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { InboxResults, PipelineMove, type InboxLead } from "@/components/inbox-results";
import { InboxViews } from "@/components/inbox-views";
import { db } from "@/lib/db";
import { getCurrentContext } from "@/lib/permissions";
import { Prisma, Role } from "@prisma/client";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Columns3, List, Search, SlidersHorizontal, X } from "lucide-react";
import { LEAD_STATUSES, pageNumber, statusLabel } from "@/lib/leads";
import { inboxFilters, inboxLink } from "@/lib/inbox-filters";
import { usageSummary } from "@/lib/billing";

function renderValue(value: unknown) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "-");
}

export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { organization, user, membership } = await getCurrentContext();
  const params = await searchParams;
  const filters = inboxFilters(params);
  const { q, status, form: formId, view, sort, layout } = filters;
  const requestedPage = pageNumber(typeof params.page === "string" ? params.page : undefined);
  const canWrite = membership.role !== "VIEWER";
  const matched = q ? await db.$queryRaw<{ id: string }[]>`SELECT s.id FROM "Submission" s JOIN "Form" f ON f.id = s."formId" WHERE f."organizationId" = ${organization.id} AND s.data::text ILIKE ${`%${q.replace(/[\\%_]/g, "\\$&")}%`}` : null;
  const where: Prisma.SubmissionWhereInput = { form: { organizationId: organization.id }, ...(formId ? { formId } : {}), ...(status ? { status: status as typeof LEAD_STATUSES[number] } : {}), ...(matched ? { id: { in: matched.map(row => row.id) } } : {}), ...(view === "unread" ? { readAt: null } : view === "mine" ? { assigneeId: user.id } : view === "unassigned" ? { assigneeId: null } : view === "overdue" ? { AND: [{ followUpAt: { lte: new Date() }, status: { in: ["NEW", "CONTACTED", "QUALIFIED"] } }] } : {}) };
  const [total, forms, views, members] = await Promise.all([
    db.submission.count({ where }),
    db.form.findMany({ where: { organizationId: organization.id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.savedInboxView.findMany({ where: { organizationId: organization.id, userId: user.id }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
    canWrite ? db.organizationMember.findMany({ where: { organizationId: organization.id, role: { in: ["OWNER", "ADMIN", "MEMBER"] } }, select: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } }) : [],
  ]);
  const pages = Math.max(1, Math.ceil(total / 25)); const page = Math.min(requestedPage, pages);
  const include = { form: { select: { name: true } }, assignee: { select: { name: true } } };
  const orderBy: Prisma.SubmissionOrderByWithRelationInput[] = sort === "followup" ? [{ followUpAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }, { id: "asc" }] : [{ createdAt: sort === "oldest" ? "asc" : "desc" }, { id: sort === "oldest" ? "asc" : "desc" }];
  const serialize = (submission: Prisma.SubmissionGetPayload<{ include: typeof include }>): InboxLead => ({ id: submission.id, updatedAt: submission.updatedAt.toISOString(), status: submission.status, read: Boolean(submission.readAt), formName: submission.form.name, assigneeName: submission.assignee?.name ?? null, followUpAt: submission.followUpAt?.toISOString() ?? null, createdAt: submission.createdAt.toISOString(), preview: Object.entries(submission.data as Record<string, unknown>).slice(0, 3).map(([key, value]) => [key, renderValue(value)]) });
  const submissions = layout === "list" ? (await db.submission.findMany({ where, include, orderBy, take: 25, skip: (page - 1) * 25 })).map(serialize) : [];
  const stages = layout === "board" ? await Promise.all(LEAD_STATUSES.filter(value => !status || status === value).map(async value => {
    const stageWhere: Prisma.SubmissionWhereInput = { AND: [where, { status: value }] };
    const [count, rows] = await Promise.all([db.submission.count({ where: stageWhere }), db.submission.findMany({ where: stageWhere, include, orderBy, take: 25 })]);
    return { status: value, count, leads: rows.map(serialize) };
  })) : [];
  const quickViews = [{ value: "", label: "All enquiries" }, { value: "unread", label: "Unread" }, { value: "mine", label: "Assigned to me" }, { value: "unassigned", label: "Unassigned" }, { value: "overdue", label: "Follow-up due" }];
  const activeFilters = [
    ...(q ? [{ key: "q", label: `Search: ${q}`, reset: "" }] : []),
    ...(status ? [{ key: "status", label: `Status: ${statusLabel(status)}`, reset: "" }] : []),
    ...(formId ? [{ key: "form", label: `Form: ${forms.find(form => form.id === formId)?.name ?? "Unavailable form"}`, reset: "" }] : []),
    ...(sort !== "newest" ? [{ key: "sort", label: sort === "oldest" ? "Oldest first" : "Follow-up date", reset: "newest" }] : []),
  ];
  const hasFilters = activeFilters.length > 0 || Boolean(view);
  const resetLink = inboxLink(inboxFilters({ layout }));
  const usage = usageSummary(organization);
  const showUsageWarning = membership.role === Role.OWNER && usage.count >= Math.ceil(usage.limit * 0.8);
  return <div className="page inbox-page">
    {/* Document navigation keeps layout changes independent of pending router transitions. */}
    <PageHeader title="Inbox" description={`${total.toLocaleString()} ${hasFilters ? "matching " : ""}${total === 1 ? "enquiry" : "enquiries"}`} action={<div className="header-actions"><Button asChild variant="outline"><Link className="button button-secondary" href={`/follow-ups${formId ? `?form=${encodeURIComponent(formId)}` : ""}`}><CalendarDays size={16} />Follow-ups</Link></Button><div className="segmented inbox-layout" aria-label="Inbox layout"><a href={inboxLink(filters, { layout: "list" })} aria-current={layout === "list" ? "page" : undefined} title="List view"><List size={16} />List</a><a href={inboxLink(filters, { layout: "board" })} aria-current={layout === "board" ? "page" : undefined} title="Pipeline view"><Columns3 size={16} />Pipeline</a></div></div>} />
    {showUsageWarning && (
      <Alert role="status">
        <AlertDescription>
          <p>
            {usage.count >= usage.limit
              ? "You’ve reached your monthly limit. Your website can accept new enquiries after you upgrade or when your allowance resets."
              : `You’ve used ${usage.count} of ${usage.limit} enquiries this month. Upgrade to keep receiving enquiries once you reach the limit.`}
          </p>
          <Link className="text-link" href="/settings#subscription">View subscription</Link>
        </AlertDescription>
      </Alert>
    )}
    <div className="inbox-view-bar">
    <nav className="inbox-quick-views" aria-label="Quick inbox views">{quickViews.map(item => <a key={item.value} href={inboxLink(filters, { view: item.value })} aria-current={view === item.value ? "page" : undefined}>{item.label}</a>)}</nav>
    <InboxViews key={`views:${JSON.stringify(filters)}`} filters={filters} views={views.map(saved => ({ id: saved.id, name: saved.name, filters: inboxFilters(saved.filters) }))} />
    </div>
    <form key={`filters:${JSON.stringify(filters)}`} className="inbox-filter-form" method="get">
      <input type="hidden" name="layout" value={layout} />
      <div className="inbox-query"><Label className="field"><span className="sr-only">Search</span><Input name="q" defaultValue={q} placeholder="Search name, email, or message" maxLength={200} /></Label><Button variant="outline" className="button button-secondary" type="submit"><Search size={16} />Search</Button></div>
      <Accordion type="single" collapsible><AccordionItem value="details" className="inbox-filter-disclosure"><AccordionTrigger><SlidersHorizontal size={16} />Filters{activeFilters.length > 0 && <span className="inbox-filter-count">{activeFilters.length}</span>}</AccordionTrigger><AccordionContent forceMount>
        <div className="inbox-advanced-filters"><Label className="field"><span>Status</span><NativeSelect aria-label="Status" name="status" defaultValue={status}><NativeSelectOption value="">All statuses</NativeSelectOption>{LEAD_STATUSES.map(value => <NativeSelectOption key={value} value={value}>{statusLabel(value)}</NativeSelectOption>)}</NativeSelect></Label><Label className="field"><span>Form</span><NativeSelect aria-label="Form" name="form" defaultValue={formId}><NativeSelectOption value="">All forms</NativeSelectOption>{forms.map(form => <NativeSelectOption key={form.id} value={form.id}>{form.name}</NativeSelectOption>)}</NativeSelect></Label><Label className="field"><span>View</span><NativeSelect aria-label="View" name="view" defaultValue={view}><NativeSelectOption value="">All enquiries</NativeSelectOption><NativeSelectOption value="unread">Unread</NativeSelectOption><NativeSelectOption value="mine">Assigned to me</NativeSelectOption><NativeSelectOption value="unassigned">Unassigned</NativeSelectOption><NativeSelectOption value="overdue">Follow-up due</NativeSelectOption></NativeSelect></Label><Label className="field"><span>Sort</span><NativeSelect aria-label="Sort" name="sort" defaultValue={sort}><NativeSelectOption value="newest">Newest first</NativeSelectOption><NativeSelectOption value="oldest">Oldest first</NativeSelectOption><NativeSelectOption value="followup">Follow-up date</NativeSelectOption></NativeSelect></Label><Button variant="outline" className="button button-secondary" type="submit">Apply</Button><a className="text-link" href={inboxLink(inboxFilters({ layout }))}>Reset</a></div>
      </AccordionContent></AccordionItem></Accordion>
    </form>
    {hasFilters && <div className="inbox-active-filters" aria-label="Active inbox filters">{activeFilters.map(filter => <a key={filter.key} href={inboxLink(filters, { [filter.key]: filter.reset })} aria-label={`Remove ${filter.label}`} title={`Remove ${filter.label}`}><span>{filter.label}</span><X size={13} aria-hidden /></a>)}<a className="inbox-clear-filters" href={resetLink}>Clear all filters</a></div>}
    <div className="inbox-result-summary"><span>{layout === "list" && total > 0 ? `${((page - 1) * 25 + 1).toLocaleString()}–${Math.min(page * 25, total).toLocaleString()} of ${total.toLocaleString()} enquiries` : `${total.toLocaleString()} ${total === 1 ? "enquiry" : "enquiries"}`}</span><span>{sort === "newest" ? "Newest first" : sort === "oldest" ? "Oldest first" : "By follow-up date"} · UTC</span></div>
    {layout === "list" ? <><Card className="panel panel-flush">{submissions.length ? <InboxResults key={inboxLink(filters, { page: String(page) })} leads={submissions} members={members.map(member => member.user)} canWrite={canWrite} /> : <EmptyState title={hasFilters ? "No matching enquiries" : "Your inbox is quiet"} description={hasFilters ? "Try a different search or clear your filters to see the rest of your inbox." : "Enquiries from your website appear here."} action={hasFilters ? <Button asChild variant="outline"><a href={resetLink}>Clear filters</a></Button> : undefined} />}</Card><nav className="pagination" aria-label="Inbox pages">{page > 1 ? <a className="icon-button" href={inboxLink(filters, { page: String(page - 1) })} aria-label="Previous page" title="Previous page"><ChevronLeft size={18} /></a> : <span />}<span>Page {page} of {pages}</span>{page < pages ? <a className="icon-button" href={inboxLink(filters, { page: String(page + 1) })} aria-label="Next page" title="Next page"><ChevronRight size={18} /></a> : <span />}</nav></> : <div className="pipeline-board" aria-label="Enquiry pipeline">{stages.map(stage => <section className="pipeline-stage" key={stage.status} aria-label={`${statusLabel(stage.status)} enquiries`}><header><Badge variant="secondary" className="lead-status" data-status={stage.status}>{statusLabel(stage.status)}</Badge><span>{stage.count.toLocaleString()}</span></header><div className="pipeline-leads">{stage.leads.map(lead => <article className="pipeline-lead" key={lead.id}><Link href={`/submissions/${lead.id}`}><strong>{lead.preview[0]?.[1] || lead.formName}</strong><span>{lead.formName}</span></Link><p>{lead.preview[1]?.[1]}</p><small>{lead.assigneeName ?? "Unassigned"}</small>{lead.followUpAt && <small>Follow up {lead.followUpAt.slice(0, 10)}</small>}<time dateTime={lead.createdAt}>{lead.createdAt.slice(0, 10)}</time>{canWrite && <PipelineMove key={lead.updatedAt} lead={lead} />}</article>)}{!stage.count && <p className="pipeline-empty">No enquiries</p>}</div>{stage.count > 25 && <a className="text-link" href={inboxLink(filters, { layout: "list", status: stage.status })}>View all {stage.count.toLocaleString()}<ChevronRight size={15} /></a>}</section>)}</div>}
  </div>;
}
