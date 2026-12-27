"use client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import type { FormStatus } from "@prisma/client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CircleDashed,
  Code2,
  FlaskConical,
  Play,
  UserRound,
} from "lucide-react";
import { AgentKit } from "@/components/agent-kit";
import { CopyButton } from "@/components/copy-button";
import { checkConnection } from "@/lib/actions/integration";
import { buildIntegrationPrompt } from "@/lib/forms/agent";
import { fetchExample, thankYouPagePath, websiteSnippet } from "@/lib/forms/integration";
import type { FormSchema } from "@/lib/forms/types";

type Route = "agent" | "snippet" | "developer";

const routes: { value: Route; Icon: typeof Bot; title: string; description: string; tag?: string }[] = [
  {
    value: "agent",
    Icon: Bot,
    title: "Ask your AI coding agent",
    description: "For a coding assistant with access to your website project.",
    tag: "Recommended",
  },
  {
    value: "snippet",
    Icon: Code2,
    title: "Paste a ready-made form",
    description: "For site builders that support custom HTML and JavaScript.",
  },
  {
    value: "developer",
    Icon: UserRound,
    title: "Send it to a developer",
    description: "For someone else who manages your website.",
  },
];

const steps = ["Choose how", "Key and website", "Add it to your site", "Check it works"];

function utc(value: string) {
  return `${new Date(value).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC`;
}

export function IntegrationWizard({
  id,
  name,
  endpoint,
  schema,
  origins,
  keyPrefix,
  checkedAt,
  latestAt,
  status = "LIVE",
  paused = false,
  initialKey = "",
}: {
  id: string;
  name: string;
  endpoint: string;
  schema: FormSchema;
  origins: string[];
  keyPrefix: string;
  checkedAt: string | null;
  latestAt: string | null;
  status?: FormStatus;
  paused?: boolean;
  initialKey?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [route, setRoute] = useState<Route>("agent");
  const [key, setKey] = useState(initialKey);
  const [origin, setOrigin] = useState(origins[0] ?? "");
  const [options, setOptions] = useState<SnippetOptions>({
    formId: `d3crm-${id}`,
    format: "html",
    test: true,
    thankYouPage: "",
  });
  const [lastCheck, setLastCheck] = useState<string | null>(null);
  const [result, setResult] = useState<{ error?: string; success?: string }>({});
  const [visited, setVisited] = useState<number[]>([]);
  const [pending, startTransition] = useTransition();
  const trimmedKey = key.trim();
  const verifiedAt = lastCheck ?? checkedAt;
  const chosen = routes.find((item) => item.value === route)!;
  const done = [
    visited.includes(0),
    Boolean(trimmedKey && origin.trim()),
    visited.includes(2),
    Boolean(latestAt),
  ];
  const summaries = [
    chosen.title,
    trimmedKey ? origin.trim() || "Website not added" : `Key begins ${keyPrefix}`,
    route === "agent" ? "Prompt" : route === "snippet" ? "Form code" : "Developer brief",
    latestAt ? "Enquiry received" : verifiedAt ? "Endpoint checked" : "Not checked yet",
  ];

  function go(next: number) {
    setStep(next);
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "start" });
    if (next > step && !visited.includes(step)) setVisited([...visited, step]);
  }

  function check() {
    startTransition(async () => {
      try {
        const reply = await checkConnection(id, trimmedKey, origin.trim());
        setResult(reply);
        if (reply.checkedAt) setLastCheck(reply.checkedAt);
      } catch {
        setResult({ error: "The check could not complete. Please try again." });
      }
    });
  }
  const missing = !trimmedKey || !origin.trim();
  return (
    <section className="form-setup" aria-label="Website setup guide">
      <ol className="setup-steps">
        {steps.map((title, index) => (
          <li key={title}>
            <button
              type="button"
              aria-label={`Step ${index + 1}: ${title}${done[index] ? ", done" : ""}`}
              aria-current={step === index ? "step" : undefined}
              disabled={pending}
              onClick={() => go(index)}
            >
              <span aria-hidden="true">
                {done[index] && step !== index ? <Check size={14} /> : index + 1}
              </span>
              <span>
                <strong>{title}</strong>
                <small>{summaries[index]}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="setup-step stack" ref={panel} tabIndex={-1}>
        <p className="phone-only note" aria-live="polite">
          Step {step + 1} of {steps.length} · {steps[step]}
        </p>
        {paused && (
          <Alert tone="warn" role="status">
            <p>
              Entries are paused on your Free plan. A successful key check won’t resume them.{" "}
              <Link href="/settings#subscription">Open subscription settings</Link> to receive enquiries.
            </p>
          </Alert>
        )}
        {status !== "LIVE" && (
          <Alert tone="warn" role="status">
            <p>
              This form is {status === "DRAFT" ? "a draft" : "archived"}.{" "}
              <Link href={`/forms/${id}#availability`}>Set it to Live</Link> before testing or receiving
              enquiries.
            </p>
          </Alert>
        )}
        {step === 0 && (
          <SetupRoutes
            route={route}
            choose={(value) => {
              setRoute(value);
              setVisited([]);
            }}
          />
        )}
        {step === 1 && (
          <>
            <h2>Add your key and website</h2>
            <Label className="field">
              <span>Publishable key</span>
              <Input
                type="password"
                autoComplete="off"
                value={key}
                maxLength={128}
                placeholder={`${keyPrefix}…`}
                aria-describedby="key-help"
                onChange={(e) => {
                  setKey(e.target.value);
                  setVisited(visited.filter((i) => i !== 2));
                  setResult({});
                }}
              />
              <small id="key-help">
                {initialKey ? (
                  "We filled this in for you. Save the key before you leave this page."
                ) : (
                  <>
                    You can add this later. Your key starts with <code>{keyPrefix}</code>. If you lost it,{" "}
                    <Link className="link" href={`/forms/${id}#api-key`}>
                      create a new key
                    </Link>
                    . The old one will stop working.
                  </>
                )}
              </small>
            </Label>
            <Label className="field">
              <span>Your website address</span>
              <Input
                type="url"
                value={origin}
                maxLength={2048}
                placeholder="https://yourbusiness.com"
                aria-describedby="origin-help"
                onChange={(e) => {
                  setOrigin(e.target.value);
                  setResult({});
                }}
              />
              <small id="origin-help">
                Include https:// and leave out the page path and final slash.{" "}
                {origins.length
                  ? `This form accepts enquiries only from ${origins.join(", ")}.`
                  : "This form accepts any website."}
              </small>
            </Label>
          </>
        )}
        {step === 2 && route === "agent" && (
          <>
            <h2>Hand it to your AI agent</h2>
            <p>
              Paste the prompt into your website’s coding assistant. Review its changes before publishing.
            </p>
            <AgentKit
              name={name}
              endpoint={endpoint}
              schema={schema}
              formKey={trimmedKey || undefined}
              origins={origins}
            />
          </>
        )}
        {step === 2 && route === "snippet" && (
          <Snippet
            name={name}
            endpoint={endpoint}
            schema={schema}
            trimmedKey={trimmedKey}
            options={options}
            change={(patch) => setOptions({ ...options, ...patch })}
          />
        )}
        {step === 2 && route === "developer" && (
          <DeveloperBrief
            name={name}
            endpoint={endpoint}
            schema={schema}
            formKey={trimmedKey || undefined}
            origins={origins}
          />
        )}
        {step === 3 && (
          <>
            <h2>Check it works</h2>
            <p>
              Run the check with your key and website address. Then send an enquiry from the live form on your
              website and check your inbox.
            </p>
            <ul className="form-checks">
              <li>
                {verifiedAt ? <Check size={16} /> : <CircleDashed size={16} />}
                <div>
                  Key and website
                  <small>{verifiedAt ? `Last accepted ${utc(verifiedAt)}` : "Not checked yet"}</small>
                </div>
              </li>
              <li>
                {latestAt ? <Check size={16} /> : <CircleDashed size={16} />}
                <div>
                  Website enquiries
                  <small>
                    {latestAt ? `Latest enquiry received ${utc(latestAt)}` : "Waiting for the first enquiry"}
                  </small>
                </div>
              </li>
            </ul>
            {missing && (
              <div className="actions">
                <small>Add your key and website address to run the check.</small>
                <Button variant="outline" onClick={() => go(1)}>
                  Go to step 2
                </Button>
              </div>
            )}
            {result.error && (
              <Alert variant="destructive">
                <p>
                  {result.error}{" "}
                  {result.error === "Form not found or inactive." &&
                    "Check that the form is live and the key in step 2 is current."}
                </p>
              </Alert>
            )}
            {result.success && (
              <Alert role="status" tone="good">
                {result.success}
              </Alert>
            )}
            <div className="actions">
              <Button asChild variant="outline">
                <Link href={`/submissions?form=${id}`}>
                  See enquiries from this form <ArrowRight size={14} />
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href={`/forms/${id}#notifications`}>Get email alerts</Link>
              </Button>
            </div>
          </>
        )}
        <footer className="spread">
          {step > 0 ? (
            <Button variant="ghost" type="button" disabled={pending} onClick={() => go(step - 1)}>
              <ArrowLeft size={15} />
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < 3 ? (
            <Button type="button" onClick={() => go(step + 1)}>
              Continue
              <ArrowRight size={15} />
            </Button>
          ) : (
            <Button type="button" disabled={pending || missing} onClick={check}>
              <FlaskConical size={15} />
              {pending ? "Checking…" : "Run endpoint check"}
            </Button>
          )}
        </footer>
      </div>
    </section>
  );
}
function DeveloperBrief({
  name,
  endpoint,
  schema,
  formKey,
  origins,
}: {
  name: string;
  endpoint: string;
  schema: FormSchema;
  formKey?: string;
  origins: string[];
}) {
  const brief = buildIntegrationPrompt({ name, endpoint, schema, key: formKey, origins });
  const example = fetchExample(endpoint, schema);
  return (
    <>
      <h2>Send this to your developer</h2>
      <p>
        Share this brief with the person who manages your website.{" "}
        {formKey ? "It includes your publishable key." : "They’ll need your publishable key separately."}
      </p>
      <div className="actions">
        <CopyButton value={brief} label="Copy developer brief" />
        <CopyButton value={endpoint} label="Copy endpoint" />
      </div>
      <details>
        <summary>Read the brief</summary>
        <pre className="code" tabIndex={0}>
          {brief}
        </pre>
      </details>
      <code className="code">POST {endpoint}</code>
      <ul className="form-contract">
        {schema.fields.map((field) => (
          <li key={field.id}>
            <code>{field.id}</code>
            <span>{field.type}</span>
            <small>{field.required ? "Required" : "Optional"}</small>
          </li>
        ))}
      </ul>
      <details>
        <summary>See a fetch example</summary>
        <div className="stack">
          <div className="actions">
            <CopyButton value={example} label="Copy example" />
          </div>
          <pre className="code" tabIndex={0}>
            {example}
          </pre>
        </div>
      </details>
    </>
  );
}

function SetupRoutes({ route, choose }: { route: Route; choose: (route: Route) => void }) {
  return (
    <>
      <h2>How would you like to add the form?</h2>
      <fieldset className="setup-routes">
        <legend className="sr-only">Setup route</legend>
        {routes.map(({ value, Icon, title, description, tag }) => (
          <label key={value}>
            <input
              type="radio"
              name="setup-route"
              value={value}
              checked={route === value}
              onChange={() => choose(value)}
            />
            <Icon size={17} aria-hidden="true" />
            <span>
              <strong>{title}</strong>
              {tag && <small className="tag">{tag}</small>}
              <small>{description}</small>
            </span>
          </label>
        ))}
      </fieldset>
    </>
  );
}
type SnippetOptions = { formId: string; format: "html" | "javascript"; test: boolean; thankYouPage: string };
function Snippet({
  name,
  endpoint,
  schema,
  trimmedKey,
  options,
  change,
}: {
  name: string;
  endpoint: string;
  schema: FormSchema;
  trimmedKey: string;
  options: SnippetOptions;
  change: (patch: Partial<SnippetOptions>) => void;
}) {
  const { formId, format, test, thankYouPage } = options;
  const validId = /^[A-Za-z][A-Za-z0-9_-]{0,79}$/.test(formId);
  const invalidThankYouPage = !test && Boolean(thankYouPage.trim()) && !thankYouPagePath(thankYouPage);

  const snippet = websiteSnippet({ name, endpoint, schema, key: trimmedKey || "YOUR_FORM_KEY", ...options });
  return (
    <>
      <h2>Paste the form into your site</h2>
      <p>
        {format === "html"
          ? "Add a custom HTML block where you want the form. Paste the code into that block."
          : "Match the ID below to your form’s ID. Add the script after the form on your website."}{" "}
        Test mode checks the connection without creating an enquiry.
      </p>
      {!trimmedKey && (
        <p className="callout warn">Replace YOUR_FORM_KEY with your publishable key before you test.</p>
      )}
      <ToggleGroup
        type="single"
        value={test ? "test" : "live"}
        onValueChange={(value) => {
          if (value) change({ test: value === "test" });
        }}
        aria-label="Snippet mode"
      >
        <ToggleGroupItem value="test">
          <FlaskConical size={15} />
          Test
        </ToggleGroupItem>
        <ToggleGroupItem value="live">
          <Play size={15} />
          Live
        </ToggleGroupItem>
      </ToggleGroup>
      <div className="fields">
        <Label className="field">
          <span>Output</span>
          <NativeSelect
            aria-label="Output"
            value={format}
            onChange={(event) => change({ format: event.target.value as typeof format })}
          >
            <NativeSelectOption value="html">Complete form (HTML)</NativeSelectOption>
            <NativeSelectOption value="javascript">Script for an existing form</NativeSelectOption>
          </NativeSelect>
        </Label>
        <Label className="field">
          <span>Form element ID</span>
          <Input
            aria-invalid={!validId || undefined}
            aria-describedby={!validId ? "id-error" : undefined}
            value={formId}
            maxLength={80}
            onChange={(event) => change({ formId: event.target.value })}
          />
        </Label>
      </div>
      {!validId && (
        <Alert id="id-error" variant="destructive" role="alert">
          <AlertDescription>
            Use an element ID starting with a letter, followed by letters, numbers, underscores, or hyphens.
          </AlertDescription>
        </Alert>
      )}
      {!test && (
        <Label className="field">
          <span>Thank-you page (optional)</span>
          <Input
            value={thankYouPage}
            maxLength={2048}
            placeholder="/thank-you"
            aria-describedby={invalidThankYouPage ? "thank-you-help thank-you-error" : "thank-you-help"}
            aria-invalid={invalidThankYouPage || undefined}
            onChange={(event) => change({ thankYouPage: event.target.value })}
          />
          <small id="thank-you-help">
            Enter a path on your website. Leave it blank to show a confirmation below the form.
          </small>
        </Label>
      )}
      {invalidThankYouPage && (
        <Alert id="thank-you-error" variant="destructive" role="alert">
          <AlertDescription>Enter a path starting with one slash, such as /thank-you.</AlertDescription>
        </Alert>
      )}
      <div className="stack">
        <div className="spread">
          <span>{test ? "Test mode · no enquiry is created" : "Live mode · real enquiries"}</span>
          {validId && !invalidThankYouPage && <CopyButton value={snippet} label="Copy code" />}
        </div>
        <pre className="code" tabIndex={0}>
          <code>{snippet}</code>
        </pre>
      </div>
      {test && (
        <p className="note">
          Once the test message appears on your site, switch to Live, copy the code again, and replace the
          test version.
        </p>
      )}
    </>
  );
}
