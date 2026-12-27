import { Role } from "@prisma/client";
import { Activity as ActivityIcon } from "lucide-react";
import Link from "next/link";
import { Empty, Group, Page, Pager } from "@/components/page";
import { Button } from "@/components/ui/button";
import { activityLabel } from "@/lib/activity";
import { db } from "@/lib/db";
import { pageNumber } from "@/lib/leads";
import { requireRole } from "@/lib/permissions";

const PER_PAGE = 30;

const CATEGORIES = [
  { value: "", label: "All activity" },
  { value: "lead", label: "Enquiries" },
  { value: "form", label: "Forms" },
  { value: "member", label: "Team" },
  { value: "organization", label: "Workspace" },
];

/** Things a visitor's enquiry sets off, with nobody signed in. */
const FROM_WEBSITE = ["lead.created", "form.connection_checked", "lead.auto_assigned"];

const dayName = (date: Date) => date.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const clock = (date: Date) => date.toLocaleTimeString("en", { timeStyle: "short", timeZone: "UTC" });

/** The first answer names the enquiry, usually with a person's name. */
function enquiryName(data: unknown) {
  return Object.values((data ?? {}) as Record<string, unknown>).find((value): value is string => typeof value === "string" && value !== "") ?? "Enquiry";
}

async function loadEntries(organizationId: string, category: string, requested: number) {
  const where = { organizationId, ...(category ? { action: { startsWith: `${category}.` } } : {}) };
  const count = await db.activity.count({ where });
  const pages = Math.max(1, Math.ceil(count / PER_PAGE));
  const page = Math.min(requested, pages);
  const entries = await db.activity.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PER_PAGE,
    skip: (page - 1) * PER_PAGE,
    include: { actor: { select: { name: true } }, submission: { select: { data: true } } },
  });
  const formIds = entries.filter(entry => entry.action.startsWith("form.") && entry.subjectId).map(entry => entry.subjectId!);
  const forms = formIds.length
    ? await db.form.findMany({ where: { organizationId, id: { in: formIds } }, select: { id: true, name: true } })
    : [];
  return { count, pages, page, entries, forms: new Map(forms.map(form => [form.id, form.name])) };
}

type Entries = Awaited<ReturnType<typeof loadEntries>>;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { organization } = await requireRole(Role.ADMIN);
  const params = await searchParams;
  const chosen = CATEGORIES.find(item => item.value === params.category) ?? CATEGORIES[0];
  const category = chosen.value;
  const { count, pages, page, entries, forms } = await loadEntries(organization.id, category, pageNumber(typeof params.page === "string" ? params.page : ""));

  const days = new Map<string, Entries["entries"]>();
  for (const entry of entries) {
    const day = dayName(entry.createdAt);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }

  return (
    <Page title="Activity" count={count.toLocaleString()}>
      <nav className="jump" aria-label="Category">
        {CATEGORIES.map(item => (
          <Link key={item.value} href={item.value ? `/activity?category=${item.value}` : "/activity"} aria-current={item.value === category ? "page" : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>
      {!count && (
        <Empty
          icon={ActivityIcon}
          title={category ? `No activity under ${chosen.label}` : "No activity recorded"}
          hint="Changes to enquiries, forms, your team and the workspace are listed here as they happen."
        >
          {category && (
            <Button asChild variant="outline">
              <Link href="/activity">Show all activity</Link>
            </Button>
          )}
        </Empty>
      )}
      {[...days].map(([day, dayEntries]) => (
        <Group key={day} title={day}>
          <ol>
            {dayEntries.map(entry => <Entry key={entry.id} entry={entry} forms={forms} />)}
          </ol>
        </Group>
      ))}
      <Pager page={page} pages={pages} link={target => `/activity?${new URLSearchParams({ category, page: String(target) })}`} />
    </Page>
  );
}

function Entry({ entry, forms }: { entry: Entries["entries"][number]; forms: Entries["forms"] }) {
  const label = activityLabel(entry);
  const who = entry.actor?.name ?? (FROM_WEBSITE.includes(entry.action) ? "Website" : "Former team member");
  // A deleted enquiry leaves no id behind, and only forms that still exist are in the map.
  const form = entry.subjectId ? forms.get(entry.subjectId) : undefined;
  const subject = entry.submissionId
    ? { href: `/submissions/${entry.submissionId}`, name: enquiryName(entry.submission?.data) }
    : form ? { href: `/forms/${entry.subjectId}`, name: form } : undefined;
  return (
    <li className="entry activity-entry">
      <div className="what">
        {subject ? (
          <Link href={subject.href}>
            {label}
            <span className="sr-only">: {subject.name}</span>
          </Link>
        ) : <strong>{label}</strong>}
        <small>{subject && <><span aria-hidden="true">{subject.name}</span> · </>}{who}</small>
      </div>
      <time className="meta" dateTime={entry.createdAt.toISOString()}>{clock(entry.createdAt)} UTC</time>
    </li>
  );
}
