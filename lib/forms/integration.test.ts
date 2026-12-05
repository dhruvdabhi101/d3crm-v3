import assert from "node:assert/strict";
import { test } from "node:test";
import { Script } from "node:vm";
import { sampleAnswers, websiteSnippet } from "./integration.ts";
import { clientInput } from "../workspaces.ts";
import { routingInput } from "../assignment.ts";
import type { FormSchema } from "./types.ts";

test("a generated snippet opens the thank-you page only on live success", async () => {
  const schema: FormSchema = { version: 1, fields: [{ id: "name", label: "Name", type: "text", required: true }] };
  for (const { testMode, status, path, expected } of [
    { testMode: false, status: 201, path: "/thank-you?from=form#next", expected: "https://client.example/thank-you?from=form#next" },
    { testMode: false, status: 422, path: "/thank-you", expected: undefined },
    { testMode: true, status: 200, path: "/thank-you", expected: undefined },
    { testMode: false, status: 201, path: "//other.example/thank-you", expected: undefined },
    { testMode: false, status: 201, path: "/\\other.example/thank-you", expected: undefined },
    { testMode: false, status: 201, path: "", expected: undefined },
  ]) {
    let submit: ((event: { preventDefault: () => void }) => Promise<void>) | undefined;
    let destination: string | undefined;
    let reset = false;
    const result = { setAttribute() {}, textContent: "" };
    class MockForm {
      get elements() { return { namedItem: () => null }; }
      querySelector() { return result; }
      querySelectorAll() { return []; }
      reportValidity() { return true; }
      reset() { reset = true; }
      addEventListener(event: string, listener: typeof submit) {
        if (event === "submit") submit = listener;
      }
    }
    const script = new Script(websiteSnippet({
      endpoint: "https://crm.example/api/v1/forms/contact/submissions",
      key: "publishable", name: "Contact", schema, formId: "contact", format: "javascript", test: testMode, thankYouPage: path,
    }));
    script.runInNewContext({
      document: { getElementById: () => new MockForm(), referrer: "" },
      HTMLFormElement: MockForm,
      FormData: class extends FormData {
        constructor() {
          super();
          this.set("name", "Ada");
        }
      },
      URLSearchParams,
      location: { origin: "https://client.example", pathname: "/contact", search: "", assign: (url: string) => { destination = url; } },
      fetch: async () => new Response(JSON.stringify(status === 422 ? { error: "Check your enquiry." } : { ok: true }), { status }),
    });
    assert.ok(submit);
    await submit({ preventDefault() {} });
    assert.equal(destination, expected);
    assert.equal(reset, !testMode && status === 201);
    assert.equal(result.textContent, status === 422 ? "Check your enquiry." : testMode ? "Connection checked. No enquiry was created." : "Thank you. Your enquiry was received.");
  }
});

test("client creation validates website origins and routing rejects invalid selections", () => {
  assert.deepEqual(clientInput(" Client ", "https://client.example/contact?secret=x"), { name: "Client", clientWebsite: "https://client.example" });
  for (const website of ["javascript:alert(1)", "https://name:password@client.example", "invalid"]) assert.throws(() => clientInput("Client", website));
  assert.throws(() => clientInput("x", ""));
  const data = new FormData(); data.set("assignmentMode", "ROUND_ROBIN");
  assert.throws(() => routingInput(data));
  data.append("assignmentMemberIds", "b"); data.append("assignmentMemberIds", "a"); data.append("assignmentMemberIds", "a"); data.set("unassignedAlertMinutes", "60");
  assert.deepEqual(routingInput(data), { assignmentMode: "ROUND_ROBIN", defaultAssigneeId: null, assignmentMemberIds: ["a", "b"], unassignedAlertMinutes: 60 });
  data.set("unassignedAlertMinutes", "-1"); assert.throws(() => routingInput(data));
});

test("generated integration code is valid JavaScript, escapes HTML and separates test/live endpoints", () => {
  const schema: FormSchema = { version: 1, fields: [
    { id: "name", label: '</script><img src=x onerror="alert(1)">', type: "text", required: true, maxLength: 5 },
    { id: "email", label: "Email", type: "email", required: true },
    { id: "quantity", label: "Quantity", type: "number", required: true },
    { id: "consent", label: "Consent", type: "checkbox", required: true },
    { id: "option", label: "Option", type: "select", options: ["<script>"], required: true },
  ] };
  assert.deepEqual(sampleAnswers(schema), { name: "Test ", email: "test@example.com", quantity: 1, consent: true, option: "<script>" });
  const config = { endpoint: "https://crm.example/api/v1/forms/contact/submissions", key: "publishable", name: "Contact", schema, formId: "contact", format: "javascript" as const, test: true };
  const js = websiteSnippet(config); new Script(js);
  assert.ok(js.includes('/verify') && !js.includes('</script>'));
  assert.ok(js.includes('pending || !form.reportValidity()') && js.includes('reply.fields') && js.includes('disabled[index]'));
  const markup = websiteSnippet({ ...config, format: "html", test: false });
  assert.ok(markup.includes('/submissions') && markup.includes('&lt;/script&gt;') && markup.includes('type="checkbox"'));
  assert.equal(markup.split('</script>').length, 2);
  assert.ok(markup.includes('maxlength="5"') && markup.includes('step="any"'));
});

test("generated file form includes a file input and sends multipart data", () => {
  const schema: FormSchema = { version: 1, fields: [
    { id: "attachment", label: "Attachment", type: "file", required: true },
  ] };
  const config = { endpoint: "https://crm.example/api/v1/forms/contact/submissions", key: "publishable", name: "Contact", schema, formId: "contact", test: true };
  const js = websiteSnippet({ ...config, format: "javascript" });
  new Script(js);
  assert.match(js, /upload.set\("payload", JSON.stringify\(body\)\)/);
  assert.match(js, /upload.set\("file:" \+ field.id, file\)/);
  assert.doesNotMatch(js, /"Content-Type": "application\/json"/);
  assert.match(websiteSnippet({ ...config, format: "html" }), /type="file" name="attachment" accept="\.pdf,\.jpg,\.jpeg,\.png" required/);
});
