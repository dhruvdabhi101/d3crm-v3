"use client";
import { Check } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { buildIntegrationPrompt } from "@/lib/forms/agent";
import type { FormSchema } from "@/lib/forms/types";

const agentTasks = [
  "Builds the form in your site's own design and framework",
  "Sends each enquiry to this form in d3CRM",
  "Adds spam protection and campaign tracking",
  "Shows clear errors, then tells you how to test it",
];

export function AgentKit({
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
  const prompt = buildIntegrationPrompt({ name, endpoint, schema, key: formKey, origins });
  return (
    <div className="stack">
      <details>
        <summary>What’s in the prompt</summary>
        <ul className="form-checks">
          {agentTasks.map((task) => (
            <li key={task}>
              <Check size={15} aria-hidden="true" />
              {task}
            </li>
          ))}
        </ul>
        <p className="note">Use a coding assistant with access to your website project.</p>
      </details>
      <div className="actions">
        <CopyButton value={prompt} label="Copy prompt" />
        <CopyButton value={JSON.stringify({ name, schema }, null, 2)} label="Copy form JSON" />
      </div>
      <p className="note">
        {formKey
          ? "Your key is in the prompt. It's publishable, so it's safe in website code."
          : "No key added, so your agent will ask you for it before connecting."}
      </p>
      <details>
        <summary>Read the full prompt</summary>
        <pre className="code" tabIndex={0}>
          {prompt}
        </pre>
      </details>
      <details>
        <summary>View form JSON</summary>
        <pre className="code" tabIndex={0}>
          {JSON.stringify({ name, schema }, null, 2)}
        </pre>
      </details>
    </div>
  );
}
