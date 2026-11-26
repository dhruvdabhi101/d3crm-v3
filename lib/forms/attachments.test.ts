import assert from "node:assert/strict";
import { test } from "node:test";
import { attachmentDisposition, attachmentErrors, readFormSubmission } from "./attachments.ts";
import { MAX_ATTACHMENT_BYTES } from "./file-limits.ts";
import { parseFormSchema, validateSubmission } from "./validate.ts";

const schema = parseFormSchema({ version: 1, fields: [
  { id: "name", label: "Name", type: "text", required: true },
  { id: "payload", label: "Document", type: "file", required: true },
] });

function submission(form: FormData) {
  return new Request("https://crm.example", { method: "POST", body: form });
}

test("reads file fields independently of JSON, preserving typed answers", async () => {
  const form = new FormData();
  form.set("payload", JSON.stringify({ name: "Ada" }));
  form.set("file:payload", new File(["%PDF-1.7"], "estimate.pdf", { type: "application/pdf" }));
  const { body, files } = await readFormSubmission(submission(form));
  assert.deepEqual(validateSubmission(schema, body, new Set(files.keys())), { success: true, data: { name: "Ada" } });
  assert.deepEqual(Object.keys(await attachmentErrors(schema, files)), []);
  assert.equal(files.get("payload")?.name, "estimate.pdf");
  assert.deepEqual(validateSubmission(schema, { name: "Ada" }), { success: false, errors: { payload: "Choose a file." } });
  assert.deepEqual(validateSubmission(schema, { name: "Ada", payload: "https://example.com/file" }), {
    success: false, errors: { payload: "Upload a file using multipart form data." },
  });
});

test("rejects oversized bodies, duplicate file parts and filenames or bytes outside accepted types", async () => {
  const form = new FormData();
  form.set("payload", "{}");
  form.set("file:payload", new File(["<html>"], "example.pdf", { type: "application/pdf" }));
  form.set("file:unknown", new File(["%PDF-1.7"], "example.pdf"));
  form.set("file:name", new File(["%PDF-1.7"], "example.pdf"));
  const { files } = await readFormSubmission(submission(form));
  assert.deepEqual({ ...await attachmentErrors(schema, files) }, {
    payload: "Choose a PDF, JPG or PNG file.", unknown: "Unknown file field.", name: "Unknown file field.",
  });
  form.append("file:payload", new File(["%PDF-1.7"], "duplicate.pdf"));
  await assert.rejects(() => readFormSubmission(submission(form)), { status: 400 });
  form.delete("file:name");
  form.set("file:payload", new Blob([new Uint8Array(MAX_ATTACHMENT_BYTES)]), "oversize.pdf");
  await assert.rejects(() => readFormSubmission(submission(form)), { status: 413 });
});

test("encodes attachment filenames without response header delimiters", () => {
  assert.equal(attachmentDisposition('résumé\r\n".pdf'), "attachment; filename=\"attachment\"; filename*=UTF-8''r%C3%A9sum%C3%A9%22.pdf");
});
