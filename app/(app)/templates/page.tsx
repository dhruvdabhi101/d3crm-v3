import { Page } from "@/components/page";
import { NewTemplate, ReplyTemplateList } from "@/components/reply-template-manager";
import { db } from "@/lib/db";
import { getCurrentContext } from "@/lib/permissions";

/** The most a workspace can keep. The server holds to the same number. */
const LIMIT = 30;

export default async function TemplatesPage() {
  const { organization, membership } = await getCurrentContext();
  const templates = await db.replyTemplate.findMany({ where: { organizationId: organization.id }, orderBy: [{ name: "asc" }, { id: "asc" }] });
  const canAdmin = membership.role === "OWNER" || membership.role === "ADMIN";
  const full = templates.length >= LIMIT;

  return (
    <Page
      title="Reply templates"
      back={{ href: "/submissions", label: "Inbox" }}
      count={templates.length ? `${templates.length} of ${LIMIT}` : undefined}
      actions={canAdmin && templates.length > 0 && <NewTemplate full={full} />}
    >
      <ReplyTemplateList
        canAdmin={canAdmin}
        limit={LIMIT}
        templates={templates.map(template => ({
          id: template.id,
          name: template.name,
          subject: template.subject,
          body: template.body,
          updatedAt: template.updatedAt.toISOString(),
        }))}
      />
    </Page>
  );
}
