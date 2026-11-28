import { Role } from "@prisma/client";
import { ArrowLeft, Copy, Mail, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { DeleteSubmissionButton, SubmissionControls, SubmissionNoteForm } from "@/components/submission-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { getCurrentContext } from "@/lib/permissions";
import { parseFormSchema } from "@/lib/forms/validate";
import { statusLabel } from "@/lib/leads";
import { activityLabel } from "@/lib/activity";
import { ATTRIBUTION_KEYS, type Attribution } from "@/lib/forms/attribution";
import { EnquiryReply } from "@/components/enquiry-reply";
import { contactName, primaryContactEmail } from "@/lib/forms/contact";
import { relatedEnquiries } from "@/lib/duplicate-leads";
import { replyContext } from "@/lib/replies";
import { nextStep, type NextStep } from "@/lib/next-step";

type StepContext = { first: string | null; date: string; status: string };

const STEP_COPY: Record<NextStep["kind"], {
  title: (context: StepContext) => string;
  body: (context: StepContext) => string;
  update: string;
}> = {
  reply: {
    title: ({ first }) => (first ? `Reply to ${first}` : "Reply to this enquiry"),
    body: () => "No one has replied yet.",
    update: "Update status",
  },
  "due-today": {
    title: () => "Follow-up due today",
    body: () => "Get in touch today, then set the next date.",
    update: "Update status",
  },
  overdue: {
    title: () => "Follow-up overdue",
    body: ({ date }) => `It was due on ${date} UTC.`,
    update: "Update status",
  },
  waiting: {
    title: ({ date }) => `Next follow-up ${date} UTC`,
    body: () => "Nothing to do until then.",
    update: "Update status",
  },
  schedule: {
    title: () => "Set a follow-up date",
    body: () => "Nothing is scheduled, so this lead won't appear in Follow-ups.",
    update: "Set follow-up date",
  },
  closed: {
    title: ({ status }) => `Marked ${status}`,
    body: () => "Change the status if this lead comes back.",
    update: "Update status",
  },
};

const NOTE_PREVIEW_LENGTH = 140;

const dateLabel = (date: Date) => date.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" });
const dateTimeLabel = (date: Date) => date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
const answerText = (value: unknown) => (typeof value === "boolean" ? (value ? "Yes" : "No") : String(value ?? ""));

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
        take: 100,
      },
    },
  });
  if (!submission) notFound();
  const members = await db.organizationMember.findMany({
    where: { organizationId: organization.id, role: { in: ["OWNER", "ADMIN", "MEMBER"] } },
    select: { user: { select: { id: true, name: true } } },
  });
  const rawSchema = submission.schemaSnapshot ?? submission.form.schema;
  const schema = parseFormSchema(rawSchema);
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
  const first = name.includes("@") || name === "Enquiry" ? null : (name.split(/\s+/)[0] ?? null);

  const step = nextStep(submission, new Date());
  const dueOn = "dueOn" in step ? new Date(`${step.dueOn}T00:00:00.000Z`) : null;
  const copy = STEP_COPY[step.kind];
  const stepContext: StepContext = {
    first,
    date: dueOn ? dateLabel(dueOn) : "",
    status: step.kind === "closed" ? statusLabel(step.status) : "",
  };
  const lastNote = step.kind === "overdue" || step.kind === "due-today" ? submission.notes[0] : undefined;
  const lastNoteText = lastNote
    ? lastNote.body.length > NOTE_PREVIEW_LENGTH
      ? `${lastNote.body.slice(0, NOTE_PREVIEW_LENGTH).trimEnd()}...`
      : lastNote.body
    : "";

  const assignee = submission.assigneeId
    ? (members.find(member => member.user.id === submission.assigneeId)?.user.name ?? "Former team member")
    : "Unassigned";
  const messages = schema.fields
    .filter(field => field.type === "textarea")
    .map(field => ({ id: field.id, label: field.label, text: typeof data[field.id] === "string" ? (data[field.id] as string).trim() : "" }))
    .filter(message => message.text);
  const messageIds = new Set(messages.map(message => message.id));
  const answers = Object.entries(data).filter(
    ([key, value]) => !messageIds.has(key) && value !== name && String(value ?? "").toLowerCase() !== email,
  );
  const attachments = schema.fields.flatMap(field =>
    (submission.attachments ?? []).filter(file => file.fieldId === field.id).map(file => ({ field, file })),
  );
  const sources = ATTRIBUTION_KEYS.filter(key => attribution?.[key]);
  const received = `${submission.createdAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC`;

  return (
    <div className="page lead-page">
      <Link className="text-link" href="/submissions">
        <ArrowLeft size={16} />
        Inbox
      </Link>
      <PageHeader
        title={name}
        description={[email, submission.form.name, received].filter(Boolean).join(" · ")}
      />
      <div className="lead-meta">
        <Badge variant="secondary" className="lead-status" data-status={submission.status}>
          {statusLabel(submission.status)}
        </Badge>
        <span className="lead-meta-item">
          <UserRound size={15} aria-hidden="true" />
          {assignee}
        </span>
        {submission.followUpAt && <span className="lead-meta-item">Follow up {dateLabel(submission.followUpAt)} UTC</span>}
      </div>

      <section className="lead-next" aria-label="Next step" data-kind={step.kind}>
        <h2>{copy.title(stepContext)}</h2>
        <p>{copy.body(stepContext)}</p>
        {lastNote && (
          <p className="lead-next-note">
            {lastNote.authorId === user.id ? "Your" : `${lastNote.author.name}'s`} last note: &ldquo;{lastNoteText}&rdquo;
          </p>
        )}
        {canWrite && (
          <div className="lead-next-actions">
            {email ? (
              <details className="lead-reply">
                <summary>
                  <Mail size={16} aria-hidden="true" />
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
              <p className="quiet-note">No email address in this enquiry.</p>
            )}
            <Button asChild variant="outline">
              <a className="button button-secondary" href="#lead-update">
                {copy.update}
              </a>
            </Button>
          </div>
        )}
      </section>

      <section className="lead-ask" aria-label="What they asked">
        <h2>What they asked</h2>
        {messages.map(message => (
          <div className="lead-message" key={message.id}>
            {messages.length > 1 && <h3>{message.label}</h3>}
            <p>{message.text}</p>
          </div>
        ))}
        {(answers.length > 0 || attachments.length > 0) && (
          <dl className="lead-facts">
            {answers.map(([key, value]) => (
              <div key={key}>
                <dt>{schema.fields.find(field => field.id === key)?.label ?? key}</dt>
                <dd>{answerText(value)}</dd>
              </div>
            ))}
            {attachments.map(({ field, file }) => (
              <div key={file.id}>
                <dt>{field.label}</dt>
                <dd>
                  <a className="text-link" href={`/api/submissions/${id}/attachments/${file.id}`}>
                    Download {file.filename}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="quiet-note">Browser origin: {submission.sourceOrigin ?? "Not recorded"}</p>
      </section>

      <div className="lead-body">
        <div className="lead-column">
          <section className="lead-panel" aria-label="Notes">
            <h2>Notes</h2>
            {canWrite && <SubmissionNoteForm id={id} />}
            {submission.notes.map(note => (
              <article className="note-row" key={note.id}>
                <p>{note.body}</p>
                <small>
                  {note.author.name} · {dateTimeLabel(note.createdAt)}
                </small>
              </article>
            ))}
            {!submission.notes.length && !canWrite && <p className="quiet-note">No notes yet.</p>}
          </section>
          <section className="lead-panel" aria-label="Activity">
            <h2>Activity</h2>
            <ol className="activity-list">
              {submission.activities.map(entry => (
                <li key={entry.id}>
                  <div>
                    <strong>{activityLabel(entry)}</strong>
                    <span>
                      {entry.actor?.name ??
                        (["lead.created", "lead.auto_assigned"].includes(entry.action) ? "Website" : "Former team member")}
                    </span>
                  </div>
                  <time>{dateTimeLabel(entry.createdAt)}</time>
                </li>
              ))}
            </ol>
            {!submission.activities.length && <p className="quiet-note">No activity recorded.</p>}
          </section>
        </div>

        <aside className="lead-column" aria-label="Lead details">
          {canWrite && (
            <section className="lead-panel" id="lead-update" aria-label="Update lead">
              <h2>Update lead</h2>
              <SubmissionControls
                key={id}
                id={id}
                status={submission.status}
                assigneeId={submission.assigneeId}
                followUpAt={submission.followUpAt?.toISOString() ?? null}
                updatedAt={submission.updatedAt.toISOString()}
                read={Boolean(submission.readAt)}
                members={members.map(member => member.user)}
              />
            </section>
          )}
          {related.total > 0 && (
            <section className="lead-panel" aria-label="Related enquiries">
              <h2>
                <Copy size={17} aria-hidden="true" />
                Same email
              </h2>
              <p className="quiet-note">
                {related.total} other {related.total === 1 ? "enquiry" : "enquiries"}
              </p>
              <ul className="lead-related">
                {related.items.map(item => (
                  <li key={item.id}>
                    <Link href={`/submissions/${item.id}`}>{item.form.name}</Link>
                    <span>
                      {statusLabel(item.status)}
                      {item.assignee ? ` / ${item.assignee.name}` : ""}
                    </span>
                    <time dateTime={item.createdAt.toISOString()}>{dateLabel(item.createdAt)}</time>
                  </li>
                ))}
              </ul>
              {related.total > related.items.length && (
                <p className="quiet-note">Showing the latest {related.items.length}.</p>
              )}
            </section>
          )}
          <section className="lead-panel" aria-label="Reported source">
            <h2>Reported source</h2>
            {sources.length > 0 ? (
              <dl className="lead-facts lead-facts-stacked">
                {sources.map(key => (
                  <div key={key}>
                    <dt>{key.replaceAll("_", " ")}</dt>
                    <dd>{attribution![key]}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="quiet-note">Not recorded.</p>
            )}
          </section>
          {canDelete && <DeleteSubmissionButton id={id} />}
        </aside>
      </div>
    </div>
  );
}

