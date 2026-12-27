import { ACTIVE_FOLLOW_UP_STATUSES } from "@/lib/follow-up-filters";
import { contactName, primaryContactEmail } from "@/lib/forms/contact";
import type { FormField } from "@/lib/forms/types";
import { parseFormSchema } from "@/lib/forms/validate";

const DAY = 86400_000;
/** Longer than any row is wide. The rest is on the enquiry itself. */
const WORDS_LENGTH = 180;

/** "Dec 27", and with the year once the day alone could mean another one. */
export function shortDay(date: Date, now: Date) {
  const far = Math.abs(date.getTime() - now.getTime()) > 300 * DAY;
  return date.toLocaleDateString("en", { month: "short", day: "numeric", ...(far ? { year: "numeric" } : {}), timeZone: "UTC" });
}

export type Due = { label: string; day: string; late: boolean };

/** When to go back to someone. An enquiry that is won, lost or spam is never late. */
export function dueDay(date: Date, status: string, now: Date): Due {
  const day = date.toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  const active = (ACTIVE_FOLLOW_UP_STATUSES as readonly string[]).includes(status);
  if (active && day === today) return { label: "Today", day, late: false };
  const late = active && day < today;
  return { label: late ? `Overdue, ${shortDay(date, now)}` : shortDay(date, now), day, late };
}

/** The questions as they were when the enquiry came in. A form that cannot be read must not hide the answers. */
export function askedFields(schema: unknown): FormField[] {
  try {
    return parseFormSchema(schema).fields;
  } catch {
    return [];
  }
}

export const answerText = (value: unknown) => (typeof value === "boolean" ? (value ? "Yes" : "No") : String(value ?? "").trim());

/** Who wrote, and the first words of what they want. */
export function leadWords(lead: { data: unknown; schemaSnapshot: unknown; contactEmail: string | null }) {
  const data = (lead.data ?? {}) as Record<string, unknown>;
  const email = lead.contactEmail ?? primaryContactEmail(lead.schemaSnapshot, data);
  const name = contactName(data, email);
  const messages = askedFields(lead.schemaSnapshot).filter(field => field.type === "textarea").map(field => answerText(data[field.id]));
  const others = Object.values(data).map(answerText).filter(text => text.toLowerCase() !== email);
  const words = (messages.some(Boolean) ? messages : others).filter(text => text && !text.startsWith(name)).join(" · ");
  return { name, words: words.replace(/\s+/g, " ").slice(0, WORDS_LENGTH) };
}
