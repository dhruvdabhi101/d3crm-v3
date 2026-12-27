import { FileInput, Plus } from "lucide-react";
import Link from "next/link";
import { Empty, Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Availability, intakePaused } from "./availability";
import { db } from "@/lib/db";
import { getCurrentContext } from "@/lib/permissions";
import { FormStatus, Role } from "@prisma/client";

export default async function FormsPage() {
  const { organization, membership } = await getCurrentContext();
  const canAdmin = membership.role === Role.OWNER || membership.role === Role.ADMIN;
  const forms = await db.form.findMany({
    where: { organizationId: organization.id },
    include: { _count: { select: { submissions: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  const firstLiveForm = forms.filter((form) => form.status === FormStatus.LIVE).at(-1);
  const paused = (form: (typeof forms)[number]) => intakePaused(form, organization.plan, firstLiveForm?.id);

  const create = canAdmin && (
    <Button asChild>
      <Link href="/forms/new">
        <Plus size={15} />
        Create form
      </Link>
    </Button>
  );
  if (!forms.length)
    return (
      <Page title="Forms">
        <Empty
          icon={FileInput}
          title="No forms yet"
          hint={
            canAdmin
              ? "Create a form and connect it to your website to receive enquiries."
              : "Ask a workspace admin to create a form for your website."
          }
        >
          {create}
        </Empty>
      </Page>
    );
  return (
    <Page title="Forms" count={forms.length.toLocaleString()} actions={create}>
      {forms.some(paused) && (
        <p className="notice">
          Your Free plan is receiving enquiries on {firstLiveForm?.name}.{" "}
          <Link href="/settings#subscription">Open subscription settings</Link> to resume paused forms.
        </p>
      )}
      <table className="list forms-list">
        <thead>
          <tr>
            <th>Form</th>
            <th>Status</th>
            <th>Publishable key</th>
            <th className="num">Enquiries</th>
          </tr>
        </thead>
        <tbody>
          {forms.map((form) => (
            <tr key={form.id}>
              <td>
                <Link href={`/forms/${form.id}`} prefetch={false}>
                  {form.name}
                </Link>
              </td>
              <td>
                <Availability status={form.status} paused={paused(form)} />
              </td>
              <td>
                <code>{form.keyPrefix}••••</code>
              </td>
              <td className="num">{form._count.submissions.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}
