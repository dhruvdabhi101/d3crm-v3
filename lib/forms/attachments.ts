import { z } from "zod";
import { readBody, readJson, RequestError } from "../security.ts";
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENT_FIELDS, MAX_ATTACHMENT_MIB } from "./file-limits.ts";
import type { FormSchema } from "./types.ts";

const JSON_BYTES = 64 * 1024;
const jpeg = Buffer.from([0xff, 0xd8, 0xff]);
const signatures = new Map([
  ["pdf", Buffer.from("%PDF-")],
  ["jpg", jpeg],
  ["jpeg", jpeg],
  ["png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
]);

export async function readFormSubmission(request: Request) {
  const files = new Map<string, File>();
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^multipart\/form-data(?:\s*;|$)/i.test(contentType)) {
    return { body: await readJson(request), files };
  }

  const bytes = await readBody(request, MAX_ATTACHMENT_BYTES + 2 * JSON_BYTES);
  let form: FormData;
  try {
    form = await new Response(bytes, { headers: { "Content-Type": contentType } }).formData();
  } catch {
    throw new RequestError("Send valid multipart form data.", 400);
  }

  let json: string | undefined;
  let total = 0;
  for (const [key, part] of form) {
    if (key === "payload" && typeof part === "string" && json === undefined) {
      json = part;
    } else if (typeof part === "string" || !/^file:[a-z][a-z0-9_]{0,49}$/.test(key) || files.has(key.slice(5)) || files.size >= MAX_ATTACHMENT_FIELDS) {
      throw new RequestError("Send one JSON payload and one file per file field.", 400);
    } else {
      total += part.size;
      files.set(key.slice(5), part);
    }
  }
  if (json === undefined) throw new RequestError("Include a JSON payload part.", 400);
  if (Buffer.byteLength(json) > JSON_BYTES || total > MAX_ATTACHMENT_BYTES) {
    throw new RequestError(`Files must total ${MAX_ATTACHMENT_MIB} MB or less and the JSON payload must fit within 64 KB.`, 413);
  }

  let body: unknown;
  try { body = JSON.parse(json); }
  catch { throw new RequestError("Submit valid JSON in the payload part.", 400); }
  return { body, files };
}

export async function attachmentErrors(schema: FormSchema, files: ReadonlyMap<string, File>) {
  const errors: Record<string, string> = Object.create(null);
  for (const [key, file] of files) {
    if (!schema.fields.some(field => field.id === key && field.type === "file")) {
      errors[key] = "Unknown file field.";
      continue;
    }
    const extension = /\.([a-z]+)$/i.exec(attachmentName(file.name))?.[1]?.toLowerCase();
    const signature = signatures.get(extension ?? "");
    if (!signature || !Buffer.from(await file.slice(0, signature.length).arrayBuffer()).equals(signature)) {
      errors[key] = "Choose a PDF, JPG or PNG file.";
    }
  }
  return errors;
}

export function attachmentName(name: string) {
  const clean = name.toWellFormed().replace(/[\p{C}\/\\]/gu, "").trim();
  const extension = /\.[a-z]{2,4}$/i.exec(clean)?.[0] ?? "";
  const stem = extension ? clean.slice(0, -extension.length) : clean;
  return (Array.from(stem).slice(0, 150 - extension.length).join("") || "attachment") + extension;
}

export function attachmentDisposition(name: string) {
  const filename = encodeURIComponent(attachmentName(name)).replace(/['()*]/g, char => `%${char.charCodeAt(0).toString(16)}`);
  return `attachment; filename="attachment"; filename*=UTF-8''${filename}`;
}

export const attachmentId = z.uuid();
