import { notFound } from "next/navigation";
import { Role } from "@prisma/client";
import { Page } from "@/components/page";
import { IntegrationWizard } from "@/components/integration-wizard";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { parseFormSchema } from "@/lib/forms/validate";
import { firstLiveForm, intakePaused } from "../../availability";
import { appUrl } from "@/lib/security";

export default async function ConnectPage({ params }: { params: Promise<{ id: string }> }) {
  const { organization } = await requireRole(Role.ADMIN);
  const form = await db.form.findFirst({
    where: { id: (await params).id, organizationId: organization.id },
    include: {
      organization: firstLiveForm(organization.id),
      submissions: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
    },
  });
  if (!form) notFound();
  return (
    <Page title="Connect your website" back={{ href: `/forms/${form.id}`, label: form.name }}>
      <IntegrationWizard
        key={form.id}
        status={form.status}
        paused={intakePaused(form, organization.plan, form.organization.forms[0]?.id)}
        id={form.id}
        name={form.name}
        endpoint={`${appUrl()}/api/v1/forms/${form.slug}/submissions`}
        schema={parseFormSchema(form.schema)}
        origins={form.allowedOrigins}
        keyPrefix={form.keyPrefix}
        checkedAt={
          form.connectionCheckedVersion === form.schemaVersion
            ? (form.connectionCheckedAt?.toISOString() ?? null)
            : null
        }
        latestAt={form.submissions[0]?.createdAt.toISOString() ?? null}
      />
    </Page>
  );
}
