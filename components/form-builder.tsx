"use client";
import { ArrowRight, Bot, Check, Code2, MessageSquare, Plus, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { fieldNames, FormPreview } from "@/components/form-preview";
import { IntegrationWizard } from "@/components/integration-wizard";
import { Group, Page } from "@/components/page";
import { Alert } from "@/components/ui/alert";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { keepingFields } from "@/components/use-kept-form";
import { createForm, updateForm, type FormActionState } from "@/lib/actions/forms";
import { FIELD_TYPES, type FormField, type FormSchema } from "@/lib/forms/types";
import { ATTACHMENT_HELP } from "@/lib/forms/file-limits";
import { buildDesignPrompt, designBriefExamples, parseAgentForm } from "@/lib/forms/agent";

const initialFields: FormField[] = [
  { id: "name", label: "Full name", type: "text", required: true, maxLength: 120 },
  { id: "email", label: "Email address", type: "email", required: true },
  { id: "message", label: "Message", type: "textarea", required: true, maxLength: 3000 },
];
const templates = [
  { name: "Contact form", icon: MessageSquare, fields: initialFields },
  { name: "Join the waitlist", icon: Users, fields: initialFields.slice(0, 2) },
  {
    name: "Project inquiry",
    icon: Code2,
    fields: [
      ...initialFields.slice(0, 2),
      {
        id: "budget",
        label: "Project budget",
        type: "select" as const,
        required: true,
        options: ["Under $5,000", "$5,000–$15,000", "$15,000+"],
      },
      { ...initialFields[2], label: "Tell us about your project" },
    ],
  },
];

type BuilderProps = {
  baseUrl: string;
  initialMode?: "manual" | "ai";
  initialForm?: {
    id: string;
    name: string;
    schema: FormSchema;
    allowedOrigins: string[];
    schemaVersion: number;
  };
};

function FieldRow({
  labelRef,
  field,
  index,
  update,
  remove,
}: {
  labelRef?: React.Ref<HTMLInputElement>;
  field: FormField;
  index: number;
  update: (patch: Partial<FormField>) => void;
  remove?: () => void;
}) {
  const type = field.type;
  return (
    <fieldset className="field-row">
      <legend className="sr-only">Field {index + 1}</legend>
      <Label className="field">
        <span>Label</span>
        <input
          ref={labelRef}
          value={field.label}
          required
          maxLength={80}
          onChange={(e) => update({ label: e.target.value })}
        />
      </Label>
      <Label className="field">
        <span>Type</span>
        <NativeSelect
          aria-label="Type"
          value={type}
          onChange={(e) =>
            update({
              type: e.target.value as FormField["type"],
              options: e.target.value === "select" ? ["Option one"] : undefined,
            })
          }
        >
          {FIELD_TYPES.map((value) => (
            <option key={value} value={value}>
              {fieldNames[value]}
            </option>
          ))}
        </NativeSelect>
      </Label>
      <Label className="field">
        <span>Field key</span>
        <input
          aria-label={`Key for ${field.label}`}
          value={field.id}
          pattern="[a-z][a-z0-9_]*"
          required
          maxLength={50}
          title="Start with a letter. Use lowercase letters, numbers and underscores."
          onChange={(e) => update({ id: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })}
        />
      </Label>
      <div className="actions">
        <Label className="check">
          <input
            type="checkbox"
            checked={field.required}
            onChange={(e) => update({ required: e.target.checked })}
          />
          Required
        </Label>
        <Button
          variant="destructive"
          size="icon"
          type="button"
          disabled={!remove}
          onClick={remove}
          aria-label={`Remove ${field.label || "field " + (index + 1)}`}
        >
          <Trash2 size={14} />
        </Button>
      </div>
      {type === "file" && (
        <small className="wide">{ATTACHMENT_HELP} Only the workspace owner can download files.</small>
      )}
      {type === "select" && (
        <Label className="field wide">
          <span>Options</span>
          <textarea
            value={field.options?.join("\n") ?? ""}
            rows={3}
            aria-describedby={`options-${index}`}
            onChange={(e) => update({ options: e.target.value.split("\n") })}
          />
          <small id={`options-${index}`}>Enter one option per line.</small>
        </Label>
      )}
    </fieldset>
  );
}

function DesignPrompt({ onImport }: { onImport: (form: ReturnType<typeof parseAgentForm>) => void }) {
  const [brief, setBrief] = useState("");
  const [json, setJson] = useState("");
  const [error, setError] = useState("");
  const prompt = buildDesignPrompt(brief);
  function importForm() {
    try {
      onImport(parseAgentForm(json));
      setError("");
    } catch (error) {
      setError(
        error instanceof SyntaxError
          ? "Copy the whole JSON reply from your AI and paste it again."
          : error instanceof Error
            ? error.message
            : "Unable to import form. Check the reply and try again.",
      );
    }
  }
  return (
    <div className="pad">
      <Label className="field">
        <span>What would you like to collect?</span>
        <textarea
          rows={4}
          value={brief}
          maxLength={5000}
          onChange={(e) => setBrief(e.target.value)}
          placeholder="A quote request for my cleaning business. Ask for a name, phone number and preferred date."
        />
      </Label>
      <div className="actions" role="group" aria-label="Example descriptions">
        <small>Try an example</small>
        {designBriefExamples.map((example) => (
          <Button
            key={example.label}
            variant="outline"
            type="button"
            aria-pressed={brief === example.brief}
            onClick={() => setBrief(example.brief)}
          >
            {brief === example.brief && <Check size={14} aria-hidden="true" />}
            {example.label}
          </Button>
        ))}
      </div>
      <p>Copy the prompt into a new chat with your AI assistant. You don’t need an API key.</p>
      <div className="actions">
        <CopyButton value={prompt} label="Copy AI prompt" />
      </div>
      <details>
        <summary>Read the prompt</summary>
        <pre className="code" tabIndex={0}>
          {prompt}
        </pre>
      </details>
      <Label className="field">
        <span>Paste the JSON from your AI</span>
        <textarea
          rows={5}
          value={json}
          maxLength={64000}
          onChange={(e) => {
            setJson(e.target.value);
            setError("");
          }}
          aria-describedby="import-help"
        />
        <small id="import-help">
          Paste the whole reply. Importing replaces the name and fields in the editor. Review them before
          saving.
        </small>
      </Label>
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="actions">
        <Button type="button" disabled={!json.trim()} onClick={importForm}>
          Import and review <ArrowRight size={15} />
        </Button>
      </div>
    </div>
  );
}

export function FormBuilder({ baseUrl, initialMode = "manual", initialForm }: BuilderProps) {
  const [fields, setFields] = useState<FormField[]>(initialForm?.schema.fields ?? initialFields);
  const [name, setName] = useState(initialForm?.name ?? "");
  const [origins, setOrigins] = useState(initialForm?.allowedOrigins.join("\n") ?? "");
  const [mode, setMode] = useState<string>(initialMode);
  const [expanded, setExpanded] = useState(false);
  const [state, action, pending] = useActionState(async (previous: FormActionState, data: FormData) => {
    try {
      return initialForm
        ? await updateForm(initialForm.id, previous, data)
        : await createForm(previous, data);
    } catch {
      return {
        error: "Could not confirm the save. Check your connection and look in Forms before trying again.",
      };
    }
  }, {});
  const feedback = useRef<HTMLDivElement>(null);
  const schema = { version: 1 as const, fields };
  const back = initialForm
    ? { href: `/forms/${initialForm.id}`, label: initialForm.name }
    : { href: "/forms", label: "Forms" };
  useEffect(() => {
    if (state.error || state.success) feedback.current?.focus();
  }, [state]);
  const newLabel = useRef<HTMLInputElement>(null);
  function addField() {
    let i = fields.length + 1;
    while (fields.some((field) => field.id === `field_${i}`)) i++;
    setFields([
      ...fields,
      { id: `field_${i}`, label: "New field", type: "text", required: false, maxLength: 500 },
    ]);
    requestAnimationFrame(() => newLabel.current?.select());
  }
  if (state.success && initialForm)
    return (
      <Page title="Edit form" back={back} layout="narrow">
        <div ref={feedback} tabIndex={-1} role="status" className="stack">
          <h2 className="actions">
            <Check size={16} />
            {state.success}
          </h2>
          <p>If you changed the fields, update your website to match.</p>
          <div className="actions">
            <Button asChild>
              <Link href={back.href}>
                Open form
                <ArrowRight size={15} />
              </Link>
            </Button>
          </div>
        </div>
      </Page>
    );
  if (state.created)
    return <CreatedForm created={state.created} baseUrl={baseUrl} name={name} schema={schema} />;
  const save = mode === "manual" && (
    <Button type="submit" form="form-editor" disabled={pending}>
      {pending ? "Saving…" : initialForm ? "Save changes" : "Create form"}
    </Button>
  );
  return (
    <Page title={initialForm ? "Edit form" : "Create a form"} back={back} actions={save}>
      <div className="form-builder">
        <Tabs value={mode} onValueChange={setMode}>
          <div className="toolbar">
            <TabsList aria-label="Form creation method">
              <TabsTrigger value="manual" disabled={pending}>
                Form editor
              </TabsTrigger>
              <TabsTrigger value="ai" disabled={pending}>
                <Bot size={15} />
                Build with AI
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="ai" forceMount hidden={mode !== "ai"}>
            <DesignPrompt
              onImport={(result) => {
                setName(result.name);
                setFields(result.schema.fields);
                setMode("manual");
                toast("Imported. Review the fields before saving.");
                window.scrollTo(0, 0);
              }}
            />
          </TabsContent>
          <TabsContent value="manual">
            <form action={action} onSubmit={keepingFields(action)} id="form-editor" aria-busy={pending}>
              <input type="hidden" name="schema" value={JSON.stringify(schema)} />
              {initialForm && <input type="hidden" name="schemaVersion" value={initialForm.schemaVersion} />}
              <div className="pad">
                {state.error && (
                  <div ref={feedback} tabIndex={-1}>
                    <Alert variant="destructive">{state.error}</Alert>
                  </div>
                )}
                <Label className="field">
                  <span>Form name</span>
                  <input
                    name="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Website contact form"
                    required
                    minLength={2}
                    maxLength={100}
                  />
                </Label>
                <div className="actions" role="group" aria-label="Templates">
                  <small>Start with</small>
                  {templates.map(({ name: title, icon: Icon, fields: templateFields }) => (
                    <Button
                      variant="outline"
                      type="button"
                      key={title}
                      onClick={() => {
                        setName(title);
                        setFields(templateFields);
                      }}
                    >
                      <Icon size={14} />
                      {title}
                    </Button>
                  ))}
                </div>
                <button
                  className="form-disclosure"
                  type="button"
                  aria-expanded={expanded}
                  aria-controls="website-access"
                  onClick={() => setExpanded(!expanded)}
                >
                  Website access <small>Optional</small>
                </button>
                <div id="website-access" hidden={!expanded}>
                  <Label className="field">
                    <span>Allowed website origins</span>
                    <textarea
                      name="allowedOrigins"
                      value={origins}
                      onChange={(e) => setOrigins(e.target.value)}
                      rows={2}
                      placeholder={"https://example.com\nhttps://www.example.com"}
                      aria-describedby="access-help"
                    />
                    <small id="access-help">
                      Enter one website address per line, without a page path. Leave blank to accept enquiries
                      from any website.
                    </small>
                  </Label>
                </div>
              </div>
              <Group title="Fields" count={fields.length}>
                {fields.map((field, index) => (
                  <FieldRow
                    labelRef={index === fields.length - 1 ? newLabel : undefined}
                    key={index}
                    index={index}
                    field={field}
                    update={(patch) =>
                      setFields(fields.map((item, i) => (i === index ? { ...item, ...patch } : item)))
                    }
                    remove={
                      fields.length === 1 ? undefined : () => setFields(fields.filter((_, i) => i !== index))
                    }
                  />
                ))}
                <div className="pad">
                  <div className="actions">
                    <Button variant="outline" type="button" disabled={fields.length >= 30} onClick={addField}>
                      <Plus size={15} />
                      Add field
                    </Button>
                    <small>{fields.length} of 30</small>
                  </div>
                  <small>
                    Each field key must match the key on your website.
                    {initialForm && " Existing responses keep their original fields."}
                  </small>
                </div>
              </Group>
            </form>
          </TabsContent>
        </Tabs>
        <FormPreview name={name} fields={fields} />
      </div>
    </Page>
  );
}

function CreatedForm({
  created,
  baseUrl,
  name,
  schema,
}: {
  created: NonNullable<FormActionState["created"]>;
  baseUrl: string;
  name: string;
  schema: FormSchema;
}) {
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => feedback.current?.focus(), []);
  return (
    <Page
      title="Connect your website"
      back={{ href: "/forms", label: "Forms" }}
      actions={
        <Button asChild variant="outline">
          <Link href={`/forms/${created.id}`}>Open form</Link>
        </Button>
      }
    >
      <div ref={feedback} tabIndex={-1} className="pad form-created">
        <h2 role="status">Form created. Connect your website below.</h2>
        <p>Save your publishable key before leaving. You won’t see it again.</p>
        <div className="actions">
          <code className="code">{created.key}</code>
          <CopyButton value={created.key} label="Copy key" />
        </div>
      </div>
      <IntegrationWizard
        id={created.id}
        name={created.name ?? name}
        endpoint={`${baseUrl}/api/v1/forms/${created.slug}/submissions`}
        schema={created.schema ?? schema}
        initialKey={created.key}
        keyPrefix={created.key.slice(0, 12)}
        origins={created.allowedOrigins ?? []}
        checkedAt={null}
        latestAt={null}
      />
    </Page>
  );
}
