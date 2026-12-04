import { FormStatus } from "@prisma/client";
import { checkQuota } from "../billing.ts";
import { db } from "../db.ts";
import { createFormKey } from "../keys.ts";
import { RequestError } from "../security.ts";
import { toSlug } from "../slug.ts";
import { parseFormSchema } from "./validate.ts";

export function parseFormInput(input: { name: string; schema: unknown; allowedOrigins: string[] }) {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 100) throw new RequestError("Use a form name between 2 and 100 characters.", 400);
  let schema;
  try { schema = parseFormSchema(input.schema); }
  catch (error) { throw new RequestError(error instanceof Error ? error.message : "Check your form fields.", 400); }
  const origins = input.allowedOrigins.map(value => value.trim().replace(/\/$/, "")).filter(Boolean);
  if (origins.length > 50) throw new RequestError("Use at most 50 allowed origins.", 400);
  const allowedOrigins = origins.map(origin => {
    const url = URL.parse(origin);
    if (!url || !["http:", "https:"].includes(url.protocol) || url.origin !== origin) {
      throw new RequestError("Use full origins without paths, such as https://example.com.", 400);
    }
    return url.origin;
  });
  return { name, schema, allowedOrigins: [...new Set(allowedOrigins)] };
}

type FormInput = ReturnType<typeof parseFormInput>;

export async function createWorkspaceForm(
  organizationId: string,
  actorId: string,
  input: FormInput,
  status: FormStatus = FormStatus.LIVE,
) {
  const key = createFormKey();
  const slug = `${toSlug(input.name) || "form"}-${crypto.randomUUID().slice(0, 8)}`;
  const form = await db.$transaction(async tx => {
    await checkQuota(tx, organizationId, "forms");
    const created = await tx.form.create({
      data: { ...input, status, slug, keyPrefix: key.prefix, keyHash: key.hash, organizationId },
      select: { id: true, name: true, slug: true, allowedOrigins: true, status: true, schemaVersion: true },
    });
    await tx.activity.create({ data: { organizationId, actorId, subjectId: created.id, action: "form.created" } });
    return created;
  });
  return { ...form, key: key.key, schema: input.schema };
}

export async function editWorkspaceForm(organizationId: string, actorId: string, id: string, schemaVersion: number, input: FormInput) {
  await db.$transaction(async tx => {
    const changed = await tx.form.updateMany({
      where: { id, organizationId, schemaVersion },
      data: { ...input, schemaVersion: { increment: 1 }, connectionCheckedAt: null, connectionCheckedVersion: null },
    });
    if (!changed.count) throw new RequestError("This form was changed or removed. Reload before editing again.", 409);
    await tx.activity.create({
      data: { organizationId, actorId, subjectId: id, action: "form.updated", details: { schemaVersion: schemaVersion + 1 } },
    });
  });
}

export async function setWorkspaceFormStatus(organizationId: string, actorId: string, id: string, status: FormStatus) {
  await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "Organization" WHERE id = ${organizationId} FOR UPDATE`;
    const form = await tx.form.findFirst({ where: { id, organizationId }, select: { status: true } });
    if (!form) throw new RequestError("Form not found.", 404);
    if (form.status === status) return;
    if (form.status === FormStatus.ARCHIVED) await checkQuota(tx, organizationId, "forms");
    await tx.form.updateMany({
      where: { id, organizationId },
      data: { status, ...(status === FormStatus.ARCHIVED ? { legacyFreeIntake: false } : {}) },
    });
    await tx.activity.create({
      data: { organizationId, actorId, subjectId: id, action: "form.status_changed", details: { previousStatus: form.status, status } },
    });
  });
}
