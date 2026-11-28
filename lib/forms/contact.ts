import { z } from "zod";
import { parseFormSchema } from "./validate.ts";

const contactEmail = z.string().email().max(254);

export function primaryContactEmail(schema: unknown, data: unknown): string | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  try {
    const answers = data as Record<string, unknown>;
    for (const field of parseFormSchema(schema).fields) {
      if (field.type !== "email" || !Object.prototype.hasOwnProperty.call(answers, field.id)) continue;
      const value = answers[field.id];
      if (typeof value !== "string" || /[\x00-\x1f\x7f,;]/.test(value)) continue;
      const parsed = contactEmail.safeParse(value.trim());
      if (parsed.success) return parsed.data.toLowerCase();
    }
  } catch {
    return null;
  }
  return null;
}

export function contactName(data: unknown, email: string | null): string {
  const answers = data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : {};
  const name = [answers.name, answers.full_name, answers.first_name].find(value => typeof value === "string" && value.trim());
  if (typeof name === "string") return name.trim().slice(0, 200);
  return email || Object.values(answers).find(value => typeof value === "string" && value.trim())?.toString().trim().slice(0, 200) || "Enquiry";
}
