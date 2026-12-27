import { type Submission, DeliveryKind, DeliveryStatus, FormStatus, Role } from "@prisma/client";
import { Check, CircleDashed, Download, ExternalLink, Pencil, Plug } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { FormConnections } from "@/components/form-connections";
import { FormDuplicator } from "@/components/form-duplicator";
import { fieldNames } from "@/components/form-preview";
import { FormRouting } from "@/components/form-routing";
import { FormStatusControl } from "@/components/form-status";
import { KeyRotator } from "@/components/key-rotator";
import { LeadStatusIcon } from "@/components/lead-status";
import { Group, Page, Prop, Props, Row } from "@/components/page";
import { RetryDelivery } from "@/components/retry-delivery";
import { Availability, firstLiveForm, intakePaused } from "../availability";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { mailConfigured } from "@/lib/deliveries";
import { historicalColumns } from "@/lib/forms/history";
import { fetchExample } from "@/lib/forms/integration";
import { parseFormSchema } from "@/lib/forms/validate";
import { getCurrentContext } from "@/lib/permissions";

function utc(value: Date) {
  return value.toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";
}

function ConnectionStep({ done, title, note }: { done: boolean; title: string; note: string }) {
  return (
    <li>
      {done ? <Check size={16} /> : <CircleDashed size={16} />}
      <div>
        {title}
        <small>{note}</small>
      </div>
    </li>
  );
}

function DeveloperDetails({ endpoint, example }: { endpoint: string; example: string }) {
  return (
    <details className="form-more">
      <summary>
        Developer details <small>API endpoint and example</small>
      </summary>
      <div className="pad">
        <code className="code">POST {endpoint}</code>
        <div className="actions">
          <CopyButton value={endpoint} label="Copy endpoint" />
          <CopyButton value={example} label="Copy example" />
          <Button asChild variant="ghost">
            <a
              href="https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API"
              target="_blank"
              rel="noreferrer"
            >
              Fetch API <ExternalLink size={13} />
            </a>
          </Button>
        </div>
        <pre className="code" tabIndex={0}>
          {example}
        </pre>
        <p className="note">
          Include a hidden <code>_gotcha</code> input in every request. Real visitors leave it empty. It helps
          catch spam.
        </p>
      </div>
    </details>
  );
}

function valueLabel(value: unknown) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "—");
}

export default async function FormDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { organization, membership, user } = await getCurrentContext();
  const canAdmin = membership.role === Role.OWNER || membership.role === Role.ADMIN;
  const { id } = await params;
  const form = await db.form.findFirst({
    where: { id, organizationId: organization.id },
    include: {
      organization: firstLiveForm(organization.id),
      submissions: { orderBy: { createdAt: "desc" }, take: 100 },
      _count: { select: { submissions: true } },
    },
  });
  if (!form) notFound();
  const members = canAdmin
    ? await db.organizationMember.findMany({
        where: { organizationId: organization.id },
        select: { user: { select: { name: true, email: true, emailVerifiedAt: true } } },
      })
    : [];
  const assignees = canAdmin
    ? await db.organizationMember.findMany({
        where: { organizationId: organization.id, role: { in: [Role.OWNER, Role.ADMIN, Role.MEMBER] } },
        select: { user: { select: { id: true, name: true } } },
      })
    : [];
  const deliveries = canAdmin
    ? await db.outboundDelivery.findMany({
        where: { formId: id, form: { organizationId: organization.id } },
        orderBy: { createdAt: "desc" },
        take: 20,
      })
    : [];
  const schema = parseFormSchema(form.schema);
  const columns = historicalColumns(form.schema, form.submissions);
  const endpoint = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/api/v1/forms/${form.slug}/submissions`;
  const checked = form.connectionCheckedVersion === form.schemaVersion ? form.connectionCheckedAt : null;
  const latest = form.submissions[0]?.createdAt ?? null;

  const live = form.status === FormStatus.LIVE;
  const paused = intakePaused(form, organization.plan, form.organization.forms[0]?.id);
  const total = form._count.submissions;
  const inbox = `/submissions?form=${id}`;
  const formUrl = `/forms/${id}`;
  const availability = form.status === FormStatus.DRAFT ? "Draft" : "Archived";
  const recipients = form.notificationEmails.length;
  const routing = { NONE: "Manual", DEFAULT: "Default assignee", ROUND_ROBIN: "Round robin" }[
    form.assignmentMode
  ];
  const labels = new Map(columns.map((column) => [column.id, column.labels.join(" / ")]));
  const enquiries = form.submissions.map((submission) => (
    <ResponseRow key={submission.id} submission={submission} labels={labels} />
  ));
  const history = deliveries.map((job) => (
    <div className="form-delivery" key={job.id}>
      <strong>{job.kind === DeliveryKind.EMAIL ? "Email" : "Webhook"}</strong>
      <small>{utc(job.createdAt)}</small>
      <span className={job.status === DeliveryStatus.FAILED ? "danger" : undefined}>
        {job.status[0] + job.status.slice(1).toLowerCase()}
      </span>
      {job.status === DeliveryStatus.FAILED && <RetryDelivery id={job.id} />}
      {job.lastError && <small className="wide">{job.lastError}</small>}
    </div>
  ));
  return (
    <Page
      title={form.name}
      back={{ href: "/forms", label: "Forms" }}
      actions={
        canAdmin && (
          <>
            <Button asChild variant="outline">
              <Link href={formUrl + "/edit"} aria-label="Edit form">
                <Pencil size={14} />
                <span className="wide-only">Edit form</span>
              </Link>
            </Button>

            <Button asChild>
              <Link href={formUrl + "/connect"}>
                <Plug size={15} />
                Connect website
              </Link>
            </Button>
          </>
        )
      }
    >
      <div className="record form-record">
        <div>
          <Group title="Website connection">
            <div className="pad">
              <ul className="form-checks">
                <ConnectionStep
                  done={live && !paused}
                  title={paused ? "Entries paused" : live ? "Form is live" : availability}
                  note={
                    paused
                      ? "Your Free plan is receiving enquiries on another form."
                      : live
                        ? "Check your connection after changing the form or website."
                        : canAdmin
                          ? "Set availability to Live and save to receive enquiries."
                          : "Ask an admin to set this form to Live."
                  }
                />
                <ConnectionStep
                  done={!!checked}
                  title="Key and website"
                  note={checked ? `Accepted ${utc(checked)}` : "Not checked yet"}
                />
                <ConnectionStep
                  done={!!latest}
                  title={latest ? "First enquiry received" : "Waiting for the first enquiry"}
                  note={
                    latest
                      ? `Latest ${utc(latest)}`
                      : checked
                        ? "Send an enquiry from your website to check that it arrives."
                        : "Connect your website and send a test enquiry."
                  }
                />
              </ul>
              {paused ? (
                <p className="note">
                  {canAdmin ? (
                    <Link href="/settings#subscription">Open subscription settings to resume enquiries.</Link>
                  ) : (
                    "Ask an admin to review the workspace plan."
                  )}
                </p>
              ) : canAdmin ? (
                <p className="note">
                  <Link href={formUrl + "/connect"}>{latest ? "Open setup guide" : "Start setup guide"}</Link>
                  {latest
                    ? " if you change your website or fields."
                    : " to add the form and check the connection."}
                </p>
              ) : (
                !latest && <p className="note">Ask a workspace admin to connect this form.</p>
              )}
            </div>
          </Group>
          <Group
            id="submissions"
            title="Latest enquiries"
            count={total.toLocaleString()}
            action={
              <Button asChild variant="ghost">
                <Link href={inbox}>View all enquiries</Link>
              </Button>
            }
            hint={
              !total &&
              (paused || !live
                ? "New enquiries appear here once this form can receive them."
                : canAdmin
                  ? "Send an enquiry from your website to see it here."
                  : "Enquiries appear here once an admin connects the website.")
            }
          >
            {enquiries.slice(0, 5)}
            {enquiries.length > 5 && (
              <details className="form-more">
                <summary>Show {enquiries.length - 5} more</summary>
                {enquiries.slice(5)}
              </details>
            )}
          </Group>
          {canAdmin && (
            <Group
              title="Recent deliveries"
              hint={
                !history.length && (
                  <>
                    {recipients || form.webhookUrl ? (
                      "Send an enquiry to see the delivery status here."
                    ) : (
                      <>
                        Set up <a href="#notifications">alerts or a webhook</a> to see deliveries here.
                      </>
                    )}
                  </>
                )
              }
            >
              {history.slice(0, 5)}
              {history.length > 5 && (
                <details className="form-more">
                  <summary>Show {history.length - 5} more</summary>
                  {history.slice(5)}
                </details>
              )}
            </Group>
          )}
          {canAdmin && (
            <>
              <Group
                title="Notifications and webhook"
                id="notifications"
                action={
                  <FormConnections
                    id={id}
                    members={members.map(({ user }) => ({
                      name: user.name,
                      email: user.email,
                      verified: Boolean(user.emailVerifiedAt),
                    }))}
                    emails={form.notificationEmails}
                    url={form.webhookUrl}
                    hasSecret={Boolean(form.webhookSecret)}
                    mailEnabled={mailConfigured()}
                  />
                }
              >
                <div className="form-summary">
                  {recipients
                    ? `${recipients} email ${recipients === 1 ? "recipient" : "recipients"}`
                    : "Email alerts off"}{" "}
                  · Webhook {form.webhookUrl ? "on" : "off"}
                </div>
              </Group>
              <Group title="Lead routing" count={routing}>
                <FormRouting
                  id={id}
                  updatedAt={form.updatedAt.toISOString()}
                  mode={form.assignmentMode}
                  defaultId={form.defaultAssigneeId}
                  memberIds={form.assignmentMemberIds}
                  minutes={form.unassignedAlertMinutes}
                  members={assignees.map((member) => member.user)}
                />
              </Group>
            </>
          )}
          <Group
            title="Form settings"
            action={
              canAdmin && (
                <FormDuplicator key={id} id={id} name={form.name} verified={Boolean(user.emailVerifiedAt)} />
              )
            }
          >
            <details className="form-more">
              <summary>
                Accepted fields <small>{schema.fields.length}</small>
              </summary>
              <ul className="form-contract pad">
                {schema.fields.map((field) => (
                  <li key={field.id}>
                    <span>
                      {field.label} <code>{field.id}</code>
                    </span>
                    <span>{fieldNames[field.type]}</span>
                    <small>{field.required ? "Required" : "Optional"}</small>
                  </li>
                ))}
              </ul>
            </details>
            <DeveloperDetails endpoint={endpoint} example={fetchExample(endpoint, schema)} />
          </Group>
        </div>
        <aside className="stackable" aria-label="Form details">
          <div id="availability" className="stack">
            <Props>
              <Prop label="Status">
                <Availability status={form.status} paused={paused} />
              </Prop>
              <Prop label="Created">
                {form.createdAt.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })} UTC
              </Prop>
              <Prop label="Enquiries">{total.toLocaleString()}</Prop>
            </Props>
            {canAdmin && <FormStatusControl id={id} status={form.status} />}
            <div className="actions">
              <Button asChild variant="outline">
                <a href={`/api/forms/${id}/export`}>
                  <Download size={14} />
                  Export CSV
                </a>
              </Button>
            </div>
          </div>
          <section id="api-key" className="stack">
            <h2>Publishable key</h2>
            <code>{form.keyPrefix}••••</code>
            <small>The full key appears only when you create or rotate it.</small>
            {canAdmin && <KeyRotator formId={id} />}
          </section>
          <section className="stack">
            <h2>
              Allowed websites {form.allowedOrigins.length > 0 && <small>{form.allowedOrigins.length}</small>}
            </h2>
            {form.allowedOrigins.length ? (
              <ul>
                {form.allowedOrigins.map((origin) => (
                  <li key={origin}>{origin}</li>
                ))}
              </ul>
            ) : (
              <small>Any website can send enquiries with this key.</small>
            )}
          </section>
        </aside>
      </div>
    </Page>
  );
}

function ResponseRow({
  submission,
  labels,
}: {
  submission: Pick<Submission, "id" | "data" | "createdAt" | "status">;
  labels: Map<string, string>;
}) {
  const answers = Object.entries((submission.data ?? {}) as Record<string, unknown>);
  const title =
    answers.map(([, answer]) => answer).find((v): v is string => typeof v === "string" && !!v.trim()) ??
    "Enquiry";
  return (
    <div className="form-response">
      <Row
        title={title.length > 120 ? title.slice(0, 119) + "…" : title}
        icon={<LeadStatusIcon status={submission.status} />}
        href={`/submissions/${submission.id}`}
        sub={<time dateTime={submission.createdAt.toISOString()}>{utc(submission.createdAt)}</time>}
      />
      {answers.length > 0 && (
        <details>
          <summary>Answers</summary>
          <Props>
            {answers.map(([key, value]) => (
              <Prop key={key} label={labels.get(key) ?? key}>
                {valueLabel(value)}
              </Prop>
            ))}
          </Props>
        </details>
      )}
    </div>
  );
}
