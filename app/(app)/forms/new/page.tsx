import { FormBuilder } from "@/components/form-builder";
import { requireRole } from "@/lib/permissions";
import { Role } from "@prisma/client";

export default async function NewFormPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  await requireRole(Role.ADMIN);
  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  return (
    <FormBuilder key={mode ?? "manual"} baseUrl={baseUrl} initialMode={mode === "ai" ? "ai" : "manual"} />
  );
}
