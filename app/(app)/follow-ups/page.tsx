import { CalendarDays, Inbox, SearchX } from "lucide-react";
import Link from "next/link";
import { FollowUpControls } from "@/components/follow-up-controls";
import { JumpLine } from "@/components/inbox-views";
import { LeadStatus } from "@/components/lead-status";
import { Empty, Group, Page, Pager, Row } from "@/components/page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { FOLLOW_UP_PERIODS, followUpFilters, followUpLink, type FollowUpFilters, type FollowUpPeriod } from "@/lib/follow-up-filters";
import { followUpAgenda } from "@/lib/follow-ups";
import { contactName } from "@/lib/forms/contact";
import { pageNumber } from "@/lib/leads";
import { getCurrentContext } from "@/lib/permissions";

export const metadata = { title: "Follow-ups" };

const DAY = 86400_000;
const periodLabels: Record<FollowUpPeriod, string> = { overdue: "Overdue", today: "Today", upcoming: "Next 7 days", all: "All scheduled" };
const NOTHING: Record<FollowUpPeriod, string> = {
  overdue: "Nothing overdue",
  today: "No follow-ups today",
  upcoming: "No follow-ups in the next 7 days",
  all: "No scheduled follow-ups",
};

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const dateLabel = (day: string) => new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00.000Z`));

type FollowUpsPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function FollowUpsPage({ searchParams }: FollowUpsPageProps) {
  const { organization, user, membership } = await getCurrentContext();
  const params = await searchParams;
  const filters = followUpFilters(params);
  const now = new Date();
  const today = isoDay(now);
  const agenda = await followUpAgenda(organization.id, user.id, filters, pageNumber(typeof params.page === "string" ? params.page : undefined), now);
  const canWrite = membership.role !== "VIEWER";
  const unavailableForm = Boolean(filters.form && !agenda.forms.some(form => form.id === filters.form));
  const filtered = filters.assignee !== "all" || Boolean(filters.form);

  const days = new Map<string, typeof agenda.rows>();
  for (const row of agenda.rows) {
    if (!row.followUpAt) continue;
    const day = isoDay(row.followUpAt);
    days.set(day, [...(days.get(day) ?? []), row]);
  }
  const dates = filters.period === "upcoming"
    ? `${dateLabel(isoDay(new Date(now.getTime() + DAY)))} to ${dateLabel(isoDay(new Date(now.getTime() + 7 * DAY)))}, UTC`
    : "Dates are in UTC";

  return (
    <Page
      title="Follow-ups"
      count={agenda.total.toLocaleString()}
      actions={
        <Button asChild variant="outline">
          <Link href="/submissions">
            <Inbox size={15} aria-hidden="true" />
            Inbox
          </Link>
        </Button>
      }
    >
      <JumpLine label="Follow-up period" current={filters.period}>
        {FOLLOW_UP_PERIODS.map(period => (
          <Link key={period} href={followUpLink(filters, { period })} aria-current={filters.period === period ? "page" : undefined}>
            {periodLabels[period]}
            <span className="count">{agenda.counts[period].toLocaleString()}</span>
          </Link>
        ))}
      </JumpLine>
      <FollowUpToolbar key={JSON.stringify(filters)} filters={filters} forms={agenda.forms} unavailableForm={unavailableForm} filtered={filtered} dates={dates} />
      {unavailableForm && (
        <Alert variant="destructive" className="inbox-problem">
          <AlertDescription>This form is not available in this workspace.</AlertDescription>
        </Alert>
      )}
      {agenda.rows.length > 0 ? (
        <div className="follow-ups">
          {Array.from(days, ([day, rows]) => (
            <Group
              key={day}
              title={dateLabel(day)}
              count={agenda.pages > 1 ? `${rows.length} on this page` : rows.length}
              action={day < today ? <Badge tone="danger">Overdue</Badge> : day === today ? <Badge tone="accent">Today</Badge> : undefined}
            >
              {rows.map(row => {
                const name = contactName(row.data, row.contactEmail);
                return (
                  <Row
                    key={row.id}
                    title={name}
                    href={`/submissions/${row.id}`}
                    sub={
                      <>
                        {row.contactEmail && row.contactEmail !== name && `${row.contactEmail} · `}
                        <Link href={`/forms/${row.form.id}`}>{row.form.name}</Link>
                      </>
                    }
                  >
                    <LeadStatus status={row.status} />
                    <span className="follow-up-assignee" title={row.assignee?.name}>{row.assignee?.name ?? "Unassigned"}</span>
                    {canWrite && <FollowUpControls id={row.id} name={name} date={day} updatedAt={row.updatedAt.toISOString()} />}
                  </Row>
                );
              })}
            </Group>
          ))}
          <Pager page={agenda.page} pages={agenda.pages} link={page => followUpLink(filters, { page: String(page) })} />
        </div>
      ) : filtered ? (
        <Empty icon={SearchX} title="No matching follow-ups" hint="Look in another period, or clear the filters to see everyone's follow-ups.">
          <Button asChild variant="outline"><Link href={followUpLink({ ...filters, assignee: "all", form: "" })}>Show all follow-ups</Link></Button>
        </Empty>
      ) : (
        <Empty icon={CalendarDays} title={NOTHING[filters.period]} hint="Open an enquiry to schedule a follow-up.">
          <Button asChild variant="outline"><Link href="/submissions">Open inbox</Link></Button>
        </Empty>
      )}
    </Page>
  );
}

type ToolbarProps = {
  filters: FollowUpFilters;
  forms: { id: string; name: string }[];
  unavailableForm: boolean;
  filtered: boolean;
  dates: string;
};

function FollowUpToolbar({ filters, forms, unavailableForm, filtered, dates }: ToolbarProps) {
  return (
    <form className="toolbar follow-up-toolbar" method="get">
      <input name="period" type="hidden" value={filters.period} />
      <Label className="field">
        <span className="sr-only">Assigned to</span>
        <NativeSelect aria-label="Assigned to" name="assignee" defaultValue={filters.assignee}>
          <NativeSelectOption value="all">Everyone</NativeSelectOption>
          <NativeSelectOption value="mine">Assigned to me</NativeSelectOption>
          <NativeSelectOption value="unassigned">Unassigned</NativeSelectOption>
        </NativeSelect>
      </Label>
      <Label className="field">
        <span className="sr-only">Form</span>
        <NativeSelect aria-label="Form" name="form" defaultValue={filters.form}>
          <NativeSelectOption value="">All forms</NativeSelectOption>
          {unavailableForm && <NativeSelectOption value={filters.form}>Unavailable form</NativeSelectOption>}
          {forms.map(form => <NativeSelectOption key={form.id} value={form.id}>{form.name}</NativeSelectOption>)}
        </NativeSelect>
      </Label>
      <Button variant="outline" type="submit">Filter</Button>
      {filtered && (
        <Button asChild variant="ghost">
          <Link href={followUpLink({ ...filters, assignee: "all", form: "" })}>Clear filters</Link>
        </Button>
      )}
      <small>{dates}</small>
    </form>
  );
}
