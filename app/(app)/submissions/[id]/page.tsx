import { Role } from "@prisma/client";
import { CalendarCheck, CalendarClock, CalendarPlus, CircleAlert, CircleCheck, Mail, MessageSquare, PenLine, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquiryReply } from "@/components/enquiry-reply";
import { LeadStatus, LeadStatusIcon } from "@/components/lead-status";
import { Page, Prop, Props } from "@/components/page";
import { DeleteSubmissionButton, SubmissionControls, SubmissionNoteForm } from "@/components/submission-controls";
import { activityLabel } from "@/lib/activity";
import { db } from "@/lib/db";
import { relatedEnquiries } from "@/lib/duplicate-leads";
import { ATTRIBUTION_KEYS, type Attribution } from "@/lib/forms/attribution";
import { contactName, primaryContactEmail } from "@/lib/forms/contact";
import { statusLabel } from "@/lib/leads";
import { nextStep, type NextStep } from "@/lib/next-step";
import { getCurrentContext } from "@/lib/permissions";
import { replyContext } from "@/lib/replies";
import { answerText, askedFields } from "../words";

export const metadata = { title: "Enquiry" };

type StepContext = { first: string | null; hasEmail: boolean; date: string; status: string };

const STEP_COPY: Record<NextStep["kind"], {
  icon: LucideIcon;
  title: (context: StepContext) => string;
  body: (context: StepContext) => string;
  update: string;
}> = {
  reply: {
    icon: Mail,
    title: ({ first }) => (first ? `Reply to ${first}` : "Reply to this enquiry"),
    body: ({ hasEmail }) => (hasEmail ? "No one has replied yet." : "They left no email address. Look for another way to reach them in what they asked."),
    update: "Update status",
  },
  "due-today": {
    icon: CalendarCheck,
    title: () => "Follow-up due today",
    body: () => "Get in touch today, then set the next date.",
    update: "Update status",
  },
  overdue: {
    icon: CircleAlert,
    title: () => "Follow-up overdue",
    body: ({ date }) => `It was due on ${date} UTC.`,
    update: "Update status",
  },
  waiting: {
    icon: CalendarClock,
    title: ({ date }) => `Next follow-up ${date} UTC`,
    body: () => "Nothing to do until then.",
    update: "Update status",
  },
  schedule: {
    icon: CalendarPlus,
    title: () => "Set a follow-up date",
    body: () => "Nothing is scheduled, so this lead won't appear in Follow-ups.",
    update: "Set follow-up date",
  },
  closed: {
    icon: CircleCheck,
    title: ({ status }) => `Marked ${status}`,
    body: () => "Change the status if this lead comes back.",
    update: "Update status",
  },
};

const NOTE_PREVIEW_LENGTH = 140;
/** Without a name or an email the first answer stands in, and that can be a whole message. */
const TITLE_LENGTH = 90;
const MOST_ACTIVITIES = 100;
/** The note itself stands in the same list, so its activity would say everything twice. */
const NOTE_ADDED = "lead.note_added";

const dateLabel = (date: Date) => date.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" });
const dateTimeLabel = (date: Date) => date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const shorten = (text: string, length: number) => (text.length > length ? `${text.slice(0, length).trimEnd()}…` : text);
const sourceLabel = (key: string) => {
  const words = key.replaceAll("_", " ");
  return words.startsWith("utm") ? words.replace("utm", "UTM") : words.charAt(0).toUpperCase() + words.slice(1);
};

type Entry = { id: string; at: Date; who: string; what: string; note?: string };

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { organization, membership, user } = await getCurrentContext();
  const { id } = await params;
  const submission = await db.submission.findFirst({
    where: { id, form: { organizationId: organization.id } },
    include: {
      form: true,
      attachments: membership.role === Role.OWNER ? { select: { id: true, fieldId: true, filename: true } } : false,
      notes: { include: { author: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      activities: {
        where: { organizationId: organization.id },
        include: { actor: { select: { name: true } } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: MOST_ACTIVITIES,
      },
    },
  });
  if (!submission) notFound();
  const members = await db.organizationMember.findMany({
    where: { organizationId: organization.id, role: { in: ["OWNER", "ADMIN", "MEMBER"] } },
    select: { user: { select: { id: true, name: true } } },
  });
  const rawSchema = submission.schemaSnapshot ?? submission.form.schema;
  const fields = askedFields(rawSchema);
  const data = submission.data as Record<string, unknown>;
  const attribution = submission.attribution as Attribution | null;
  const canWrite = membership.role !== Role.VIEWER;
  const canDelete = membership.role === Role.OWNER || membership.role === Role.ADMIN;
  const related = await relatedEnquiries(organization.id, id);
  const templates = canWrite
    ? await db.replyTemplate.findMany({
        where: { organizationId: organization.id },
        orderBy: [{ name: "asc" }, { id: "asc" }],
        take: 30,
      })
    : [];
  const email = primaryContactEmail(rawSchema, submission.data);
  const name = contactName(data, email);
  const first = name.includes("@") || !(data.name || data.full_name || data.first_name) ? null : (name.split(/\s+/)[0] ?? null);

  const step = nextStep(submission, new Date());
  const dueOn = "dueOn" in step ? new Date(`${step.dueOn}T00:00:00.000Z`) : null;
  const copy = STEP_COPY[step.kind];
  const stepContext: StepContext = {
    first,
    hasEmail: Boolean(email),
    date: dueOn ? dateLabel(dueOn) : "",
    status: step.kind === "closed" ? statusLabel(step.status) : "",
  };
  const lastNote = step.kind === "overdue" || step.kind === "due-today" ? submission.notes[0] : undefined;

  const assignee = submission.assigneeId
    ? (members.find(member => member.user.id === submission.assigneeId)?.user.name ?? "Former team member")
    : "Unassigned";
  const messages = fields
    .filter(field => field.type === "textarea")
    .map(field => ({ id: field.id, label: field.label, text: typeof data[field.id] === "string" ? answerText(data[field.id]) : "" }))
    .filter(message => message.text);
  const messageIds = new Set(messages.map(message => message.id));
  const answers = Object.entries(data).filter(
    ([key, value]) => !messageIds.has(key) && value !== name && String(value ?? "").toLowerCase() !== email,
  );
  const attachments = fields.flatMap(field =>
    (submission.attachments ?? []).filter(file => file.fieldId === field.id).map(file => ({ field, file })),
  );
  const sources = ATTRIBUTION_KEYS.filter(key => attribution?.[key]);

  const history: Entry[] = [
    ...submission.notes.map(note => ({ id: note.id, at: note.createdAt, who: note.author.name, what: "Note", note: note.body })),
    ...submission.activities.filter(entry => entry.action !== NOTE_ADDED).map(entry => ({
      id: entry.id,
      at: entry.createdAt,
      who: entry.actor?.name ?? (["lead.created", "lead.auto_assigned"].includes(entry.action) ? "Website" : "Former team member"),
      what: activityLabel(entry),
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <Page title={shorten(name, TITLE_LENGTH)} back={{ href: "/submissions", label: "Inbox" }}>
      <section className="lead-next" aria-label="Next step" data-kind={step.kind}>
        <copy.icon size={16} aria-hidden="true" />
        <div>
          <h2>{copy.title(stepContext)}</h2>
          <p>{copy.body(stepContext)}</p>
          {lastNote && (
            <p className="lead-last-note">
              {lastNote.authorId === user.id ? "Your" : `${lastNote.author.name}'s`} last note: &ldquo;{shorten(lastNote.body.replace(/\s+/g, " "), NOTE_PREVIEW_LENGTH)}&rdquo;
            </p>
          )}
        </div>
        {/* On a wide screen the form it leads to stands right beside it. */}
        {canWrite && <a className="link" href="#lead-update">{copy.update}</a>}
      </section>

      <div className="record lead">
        <div className="lead-main">
          <section className="lead-ask" aria-label="What they asked">
            <h2>What they asked</h2>
            {messages.map(message => (
              <div className="lead-message" key={message.id}>
                {messages.length > 1 && <h3>{message.label}</h3>}
                <p>{message.text}</p>
              </div>
            ))}
            {answers.length > 0 && (
              <Props>
                {answers.map(([key, value]) => (
                  <Prop key={key} label={fields.find(field => field.id === key)?.label ?? key} none="No answer">
                    {answerText(value) && <span className="lead-answer">{answerText(value)}</span>}
                  </Prop>
                ))}
              </Props>
            )}
            {!messages.length && !answers.length && <p className="note">They left no message.</p>}
          </section>

          {canWrite && (email ? (
            <details className="lead-reply">
              <summary className="btn primary">
                <Mail size={15} aria-hidden="true" />
                Reply by email
              </summary>
              <EnquiryReply
                key={id}
                email={email}
                templates={templates.map(template => ({
                  id: template.id,
                  name: template.name,
                  subject: template.subject,
                  body: template.body,
                  updatedAt: template.updatedAt.toISOString(),
                }))}
                context={replyContext(data, submission.form.name, organization.name, user.name)}
              />
            </details>
          ) : (
            <p className="note">No email address in this enquiry, so you cannot reply from here.</p>
          ))}
        </div>

        <aside className="lead-side" aria-label="Lead details">
          {canWrite ? (
            <section id="lead-update" aria-label="Update lead">
              <SubmissionControls
                key={id}
                id={id}
                status={submission.status}
                assigneeId={submission.assigneeId}
                followUpAt={submission.followUpAt?.toISOString() ?? null}
                updatedAt={submission.updatedAt.toISOString()}
                read={Boolean(submission.readAt)}
                members={members.map(member => member.user)}
                primary={!email}
              />
            </section>
          ) : (
            <section aria-label="Status">
              <Props>
                <Prop label="Status"><LeadStatus status={submission.status} /></Prop>
                <Prop label="Assigned to">{assignee}</Prop>
                <Prop label="Follow up" none="Not set">{submission.followUpAt && `${dateLabel(submission.followUpAt)} UTC`}</Prop>
              </Props>
            </section>
          )}
          <section aria-label="Contact and form">
            <h2>Contact and form</h2>
            <Props>
              <Prop label="Email" none="Not given">{email}</Prop>
              <Prop label="Form">{submission.form.name}</Prop>
              <Prop label="Received">{dateTimeLabel(submission.createdAt)} UTC</Prop>
              <Prop label="Browser origin" none="Not recorded">{submission.sourceOrigin}</Prop>
            </Props>
          </section>
          {attachments.length > 0 && (
            <section aria-label="Files">
              <h2>Files</h2>
              <Props>
                {attachments.map(({ field, file }) => (
                  <Prop key={file.id} label={field.label}>
                    <a className="link" href={`/api/submissions/${id}/attachments/${file.id}`}>Download {file.filename}</a>
                  </Prop>
                ))}
              </Props>
            </section>
          )}
          <section aria-label="Reported source">
            <h2>Reported source</h2>
            {sources.length > 0 ? (
              <Props>
                {sources.map(key => <Prop key={key} label={sourceLabel(key)}>{attribution![key]}</Prop>)}
              </Props>
            ) : (
              <p className="note">Not recorded.</p>
            )}
          </section>
          {related.total > 0 && (
            <section aria-label="Related enquiries">
              <h2>
                Same email
                <span className="count">{related.total.toLocaleString()} other {related.total === 1 ? "enquiry" : "enquiries"}</span>
              </h2>
              <ul className="lead-related">
                {related.items.map(item => (
                  <li key={item.id}>
                    <LeadStatusIcon status={item.status} />
                    <div>
                      <Link href={`/submissions/${item.id}`}>{item.form.name}</Link>
                      <small>{[statusLabel(item.status), item.assignee?.name].filter(Boolean).join(", ")}</small>
                    </div>
                    <time dateTime={item.createdAt.toISOString()}>{dateLabel(item.createdAt)}</time>
                  </li>
                ))}
              </ul>
              {related.total > related.items.length && <p className="note">Showing the latest {related.items.length}.</p>}
            </section>
          )}
        </aside>

        <section className="lead-log" aria-label="Notes and history">
          <h2>
            Notes and history
            <span className="count">Times are in UTC</span>
          </h2>
          {canWrite && <SubmissionNoteForm id={id} />}
          {history.length > 0 ? (
            <ol className="timeline">
              {history.map(entry => <HistoryEntry key={entry.id} entry={entry} />)}
            </ol>
          ) : (
            <p className="note">Nothing yet. Notes and changes to this enquiry appear here.</p>
          )}
          {submission.activities.length === MOST_ACTIVITIES && <p className="note">Only the latest {MOST_ACTIVITIES} changes are shown.</p>}
          {canDelete && <DeleteSubmissionButton id={id} />}
        </section>
      </div>
    </Page>
  );
}

function HistoryEntry({ entry }: { entry: Entry }) {
  const Icon = entry.note ? MessageSquare : PenLine;
  return (
    <li data-note={entry.note ? "" : undefined}>
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
      <div>
        <strong>{entry.note ? entry.who : entry.what}</strong>
        <small>
          {!entry.note && `${entry.who}, `}
          <time dateTime={entry.at.toISOString()}>{dateTimeLabel(entry.at)}</time>
        </small>
        {entry.note && <p>{entry.note}</p>}
      </div>
    </li>
  );
}
