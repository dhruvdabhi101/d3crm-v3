import { ChartNoAxesCombined } from "lucide-react";
import Link from "next/link";
import { LeadStatus } from "@/components/lead-status";
import { Empty, Figures, Group, Page } from "@/components/page";
import { ArrivalHeatmap, BarTable, ResponseCohorts, share, TrendChart } from "@/components/report-charts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { db } from "@/lib/db";
import { getCurrentContext } from "@/lib/permissions";
import { busiestSlot, contactDuration, fillDays, leadReport, percentChange, reportRange, reportTrends, type ReportRange } from "@/lib/reports";

const presets = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "12 months" },
] as const;

type Report = Awaited<ReturnType<typeof leadReport>>;
type Trends = Awaited<ReturnType<typeof reportTrends>>;

function change(current: number, previous: number, days: number) {
  const percent = percentChange(current, previous);
  if (percent === null) return "No earlier data to compare";
  const before = days === 1 ? "the day before" : `the previous ${days} days`;
  if (percent === 0) return `Same as ${before}`;
  return `${percent > 0 ? "Up" : "Down"} ${Math.abs(percent)}% on ${before}`;
}

function dayRange(from: string, to: string) {
  const format = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return from === to ? format(from) : `${format(from)} – ${format(to)}`;
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { organization } = await getCurrentContext();
  const params = await searchParams;
  const get = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  let range; let error;
  try { range = reportRange(get("from"), get("to")); } catch (value) { error = value instanceof Error ? value.message : "Invalid date range."; }
  const forms = await db.form.findMany({ where: { organizationId: organization.id }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  const formId = get("form");
  if (formId && !forms.some(form => form.id === formId)) error = "Choose a form in this workspace.";
  const [report, trends] = range && !error
    ? await Promise.all([leadReport(organization.id, range, formId), reportTrends(organization.id, range, formId)])
    : [null, null];

  return (
    <Page title="Reports">
      <Period forms={forms} formId={formId} range={range} from={get("from")} to={get("to")} />
      {error && (
        <Alert variant="destructive" role="alert" className="report-error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {report && trends && range && <Results report={report} trends={trends} range={range} formId={formId} />}
    </Page>
  );
}

type PeriodProps = { forms: { id: string; name: string }[]; formId: string; range?: ReportRange; from: string; to: string };

/** Which dates and which form the numbers below are about. */
function Period({ forms, formId, range, from, to }: PeriodProps) {
  const today = new Date().toISOString().slice(0, 10);
  const presetHref = (days: number) => {
    const query = new URLSearchParams({ from: new Date(Date.parse(`${today}T00:00:00Z`) - (days - 1) * 86400_000).toISOString().slice(0, 10), to: today });
    if (formId) query.set("form", formId);
    return `/reports?${query}`;
  };
  const span = range ? Math.round((range.end.getTime() - range.start.getTime()) / 86400_000) : 0;
  const active = range?.to === today ? presets.find(preset => preset.days === span)?.days : undefined;
  return (
    <section className="toolbar report-period" aria-label="Report period">
      <nav className="switch" aria-label="Quick periods">
        {presets.map(preset => (
          <Link key={preset.days} href={presetHref(preset.days)} aria-current={active === preset.days ? "page" : undefined}>
            {preset.label}
          </Link>
        ))}
      </nav>
      {/* The key gives fresh fields when a quick period changes the address. */}
      <form key={`${from}:${to}:${formId}:${range?.from}:${range?.to}`} method="get">
        <Label className="field">
          <span>From (UTC)</span>
          <Input name="from" type="date" defaultValue={from || range?.from} required />
        </Label>
        <Label className="field">
          <span>To (UTC)</span>
          <Input name="to" type="date" defaultValue={to || range?.to} required />
        </Label>
        <Label className="field report-form">
          <span>Form</span>
          <NativeSelect name="form" defaultValue={formId}>
            <NativeSelectOption value="">All forms</NativeSelectOption>
            {forms.map(form => <NativeSelectOption key={form.id} value={form.id}>{form.name}</NativeSelectOption>)}
          </NativeSelect>
        </Label>
        <Button variant="outline" type="submit">Update</Button>
      </form>
    </section>
  );
}

function Results({ report, trends, range, formId }: { report: Report; trends: Trends; range: ReportRange; formId: string }) {
  const { totals } = report;
  const total = totals.total - totals.spam;
  const spam = totals.spam ? `${totals.spam.toLocaleString()} spam not counted` : "";

  if (total === 0 && trends.previous.total === 0) {
    return (
      <Empty
        icon={ChartNoAxesCombined}
        title="No enquiries in this period"
        hint={`Choose another period or connect a website form.${spam ? ` ${spam}.` : ""}`}
      >
        <Button asChild variant="outline">
          <Link href="/forms">Go to forms</Link>
        </Button>
      </Empty>
    );
  }

  const days = Math.round((range.end.getTime() - range.start.getTime()) / 86400_000);
  const today = new Date().toISOString().slice(0, 10);
  const busiest = busiestSlot(trends.arrivals);
  const statuses = [
    ["NEW", totals.new],
    ["CONTACTED", totals.inContact],
    ["QUALIFIED", totals.qualified],
    ["WON", totals.won],
    ["LOST", totals.lost],
  ] as const;
  const won = (row: { won: number; total: number }) => row.won
    ? `${row.won.toLocaleString()} · ${share(row.won, row.total)}`
    : <span className="report-zero">0</span>;
  const overdueHref = `/follow-ups?${new URLSearchParams({ period: "overdue", ...(formId ? { form: formId } : {}) })}`;

  return (
    <>
      <section className="report-figures" aria-label="Headline numbers">
        <Figures
          items={[
            ["Enquiries", <Figure key="total" value={total.toLocaleString()} note={change(total, trends.previous.total, days)} />],
            ["Won", <Figure key="won" value={totals.won.toLocaleString()} note={change(totals.won, trends.previous.won, days)} />],
            ["Enquiry to won", <Figure key="rate" value={total ? `${(totals.won * 100 / total).toFixed(1)}%` : "–"} note="Of enquiries in this period, spam excluded" />],
            ["Time to first contact", <Figure key="contact" value={contactDuration(totals.contactSeconds)} note={totals.contacted ? `Average across ${totals.contacted.toLocaleString()} contacted ${totals.contacted === 1 ? "enquiry" : "enquiries"}` : "No contacted enquiries"} />],
          ]}
        />
      </section>

      <Group
        title="Enquiries by day"
        action={<small>{dayRange(range.from, range.to)}{spam && ` · ${spam}`}</small>}
        hint={total ? undefined : "No enquiries in this period."}
      >
        {total > 0 && <TrendChart days={fillDays(range, report.daily)} today={today} />}
      </Group>

      <div className="report-pair">
        <Group title="Current status">
          <BarTable
            caption="Where the enquiries received in this period stand now"
            label="Status"
            count="Enquiries"
            extra="Share"
            whole={total}
            rows={statuses.map(([status, value]) => ({ key: status, label: <LeadStatus status={status} />, value, extra: share(value, total) }))}
          />
          {totals.overdue > 0 && (
            <p className="report-overdue">
              <Link className="link danger" href={overdueHref}>
                {totals.overdue.toLocaleString()} {totals.overdue === 1 ? "follow-up on these enquiries is" : "follow-ups on these enquiries are"} overdue
              </Link>
            </p>
          )}
        </Group>
        <Group
          title="When enquiries arrive"
          action={<small>{busiest ? <>Busiest: <strong>{busiest}</strong></> : "No enquiries in this period."}</small>}
        >
          <ArrivalHeatmap grid={trends.arrivals} />
        </Group>
      </div>

      <Group title="How quickly you reply" hint={trends.cohorts.length ? "Share of each week’s enquiries, grouped by the week they arrived." : "No enquiries in this period."}>
        {trends.cohorts.length > 0 && <ResponseCohorts cohorts={trends.cohorts} />}
      </Group>

      <div className="report-pair">
        <Group title="By form" hint={report.forms.length ? undefined : "No enquiries in this period."}>
          {report.forms.length > 0 && (
            <BarTable
              caption="Enquiries and won enquiries by form"
              label="Form"
              count="Enquiries"
              extra="Won"
              rows={report.forms.map(form => ({
                key: form.id,
                label: <Link className="link" href={`/submissions?form=${form.id}`}>{form.name}</Link>,
                value: form.total,
                extra: won(form),
              }))}
            />
          )}
        </Group>
        <Group
          title="By source"
          action={<small>Campaign source or website origin</small>}
          hint={report.sources.length ? undefined : "No sources in this period."}
        >
          {report.sources.length > 0 && (
            <BarTable
              caption="Enquiries and won enquiries by source"
              label="Source"
              count="Enquiries"
              extra="Won"
              rows={report.sources.map(source => ({
                key: source.source,
                label: source.source === "Unknown" ? "Not tagged" : source.source,
                value: source.total,
                extra: won(source),
              }))}
            />
          )}
        </Group>
      </div>
    </>
  );
}

function Figure({ value, note }: { value: string; note: string }) {
  return (
    <>
      {value}
      <small>{note}</small>
    </>
  );
}
