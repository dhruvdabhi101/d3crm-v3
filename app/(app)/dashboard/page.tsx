import { FileInput, Inbox, Plus } from "lucide-react";
import Link from "next/link";
import { LeadStatusIcon } from "@/components/lead-status";
import { Empty, Group, Page, Row } from "@/components/page";
import { Button } from "@/components/ui/button";
import { WeeklyActivity } from "@/components/weekly-activity";
import { db } from "@/lib/db";
import { ACTIVE_FOLLOW_UP_STATUSES, followUpRange } from "@/lib/follow-up-filters";
import { getCurrentContext } from "@/lib/permissions";
import { leadReport, reportRange } from "@/lib/reports";
import { weeklyDays } from "@/lib/weekly-activity";

/** The first answer names the enquiry, usually with a person's name. The second one explains it. */
function preview(data: unknown) {
  const [title = "Enquiry", more] = Object.values((data ?? {}) as Record<string, unknown>).filter((value): value is string => typeof value === "string" && value !== "");
  return { title, more };
}
const shortDay = (date: Date) => date.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });

export default async function DashboardPage() {
  const { organization, membership } = await getCurrentContext();
  const canAdmin = ["OWNER", "ADMIN"].includes(membership.role);
  const now = new Date();
  const days = weeklyDays([], now);
  const mine = { form: { organizationId: organization.id } };
  const scheduled = { ...mine, status: { in: [...ACTIVE_FOLLOW_UP_STATUSES] } };
  const [forms, submissions, recent, unread, overdue, today, followUps, report] = await Promise.all([
    db.form.count({ where: { organizationId: organization.id } }),
    db.submission.count({ where: mine }),
    db.submission.findMany({ where: mine, select: { id: true, data: true, status: true, readAt: true, createdAt: true, form: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.submission.count({ where: { ...mine, readAt: null } }),
    db.submission.count({ where: { ...scheduled, followUpAt: followUpRange("overdue", now) } }),
    db.submission.count({ where: { ...scheduled, followUpAt: followUpRange("today", now) } }),
    db.submission.findMany({ where: { ...scheduled, followUpAt: { not: null } }, select: { id: true, data: true, status: true, followUpAt: true, form: { select: { name: true } } }, orderBy: [{ followUpAt: "asc" }, { id: "asc" }], take: 5 }),
    leadReport(organization.id, reportRange(days[0].day, days[6].day, now)),
  ]);
  const todayDay = now.toISOString().slice(0, 10);
  const create = canAdmin && <Button asChild variant={submissions ? "outline" : "default"}><Link href="/forms/new"><Plus size={15} />Create form</Link></Button>;

  if (!submissions) return (
    <Page title="Overview">
      <Empty icon={forms ? Inbox : FileInput} title="No enquiries yet" hint={forms ? "Connect a form to your website. Each enquiry it sends will appear here." : "Create a form and connect it to your website. Each enquiry it sends will appear here."}>
        {canAdmin && (forms ? <Button asChild><Link href="/forms">Connect a form</Link></Button> : create)}
      </Empty>
    </Page>
  );

  const priorities = [
    { label: "Overdue", value: overdue, href: "/follow-ups?period=overdue", attention: overdue > 0 },
    { label: "Due today", value: today, href: "/follow-ups?period=today" },
    { label: "Unread enquiries", value: unread, href: "/submissions?view=unread" },
  ];
  return (
    <Page title="Overview" actions={create}>
      <section className="priorities" aria-label="Your priorities">
        {priorities.map(({ label, value, href, attention }) => (
          <Link className="stat-card" href={href} key={label} data-attention={attention}>
            <span className="muted">{label}</span>
            <strong className="metric">{value.toLocaleString()}</strong>
          </Link>
        ))}
      </section>
      <Group
        title="Next follow-ups"
        action={<Button asChild variant="ghost"><Link href="/follow-ups?period=all">All follow-ups</Link></Button>}
        hint={followUps.length ? undefined : "Nothing is planned. Open an enquiry to set the date of its next step."}
      >
        {followUps.map(lead => {
          const { title, more } = preview(lead.data);
          const day = lead.followUpAt!.toISOString().slice(0, 10);
          return (
            <Row key={lead.id} href={`/submissions/${lead.id}`} title={title} sub={[more, lead.form.name].filter(Boolean).join(" · ")} icon={<LeadStatusIcon status={lead.status} />}>
              <time dateTime={day} className={day < todayDay ? "danger" : undefined} title="Dates are in UTC">
                {day < todayDay ? `Overdue, ${shortDay(lead.followUpAt!)}` : day === todayDay ? "Today" : shortDay(lead.followUpAt!)}
              </time>
            </Row>
          );
        })}
      </Group>
      <Group title="Latest enquiries" count={submissions.toLocaleString()} action={<Button asChild variant="ghost"><Link href="/submissions">View inbox</Link></Button>}>
        {recent.map(lead => {
          const { title, more } = preview(lead.data);
          return (
            <Row key={lead.id} href={`/submissions/${lead.id}`} title={title} sub={[more, lead.form.name].filter(Boolean).join(" · ")} icon={<LeadStatusIcon status={lead.status} />}>
              {!lead.readAt && <span className="unread">Unread</span>}
              <time dateTime={lead.createdAt.toISOString()}>{shortDay(lead.createdAt)}</time>
            </Row>
          );
        })}
      </Group>
      <WeeklyActivity days={weeklyDays(report.daily, now)} total={report.totals.total - report.totals.spam} won={report.totals.won} />
    </Page>
  );
}
