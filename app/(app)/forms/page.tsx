
import { Button } from "@/components/ui/button";
import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { db } from "@/lib/db";
import { getCurrentContext } from "@/lib/permissions";
import { FormStatus, Plan, Role } from "@prisma/client";

export default async function FormsPage() {
  const { organization, membership } = await getCurrentContext();
  const canAdmin = membership.role === Role.OWNER || membership.role === Role.ADMIN;
  const forms = await db.form.findMany({ where: { organizationId: organization.id }, include: { _count: { select: { submissions: true } } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] });
  const firstLiveForm = forms.filter(form => form.status === FormStatus.LIVE).at(-1);
  const intakePaused = (form: (typeof forms)[number]) => organization.plan === Plan.FREE &&
    form.status === FormStatus.LIVE && !form.legacyFreeIntake && form.id !== firstLiveForm?.id;
  return (
    <div className="page">
      <PageHeader title="Forms" action={canAdmin ? <Button asChild variant="default"><Link className="button button-primary" href="/forms/new"><Plus size={16} />New form</Link></Button> : undefined} />
      {forms.some(intakePaused) && <p>Your Free plan is receiving entries on {firstLiveForm?.name}. <Link className="text-link" href="/settings#subscription">Open subscription settings</Link> to resume paused forms.</p>}
      {forms.length ? <div className="card-grid">{forms.map((form) => (
        <Link className="form-card" href={`/forms/${form.id}`} key={form.id}>
          <div className="form-card-top"><span className="form-glyph" aria-hidden><i /><i /><i /></span>{intakePaused(form) ? <span>Entries paused</span> : <StatusPill status={form.status} />}</div>
          <div><h2>{form.name}</h2><p>{form._count.submissions} {form._count.submissions === 1 ? "submission" : "submissions"}</p></div>
          <div className="form-card-bottom"><code>{form.keyPrefix}••••</code><ArrowRight size={16} /></div>
        </Link>
      ))}</div> : <div className="panel"><EmptyState title="No forms yet" description="Create a form to connect your website." action={canAdmin ? <Button asChild variant="default"><Link className="button button-primary" href="/forms/new"><Plus size={16} />Create form</Link></Button> : undefined} /></div>}
    </div>
  );
}
