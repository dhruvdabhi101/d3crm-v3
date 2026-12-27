"use client";

import { ExternalLink, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import type { SavedReplyTemplate } from "@/components/reply-template-manager";
import { useConfirm } from "@/components/ui-providers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { expandReply, REPLY_PRESETS, replyMailto, type ReplyContext } from "@/lib/replies";

type EnquiryReplyProps = { email: string; templates: SavedReplyTemplate[]; context: ReplyContext };

function mailLink(email: string, subject: string, body: string) {
  try {
    return { href: replyMailto(email, subject, body) };
  } catch (issue) {
    return { error: issue instanceof Error ? issue.message : "Check the draft fields." };
  }
}

export function EnquiryReply({ email, templates, context }: EnquiryReplyProps) {
  const confirm = useConfirm();
  const [selected, setSelected] = useState(templates[0] ? `saved:${templates[0].id}` : "preset:0");
  const [draft, setDraft] = useState(() => expandReply(templates[0] ?? REPLY_PRESETS[0], context));
  const [dirty, setDirty] = useState(false);
  const { href, error } = mailLink(email, draft.subject, draft.body);

  function load(id: string) {
    const content = id.startsWith("saved:") ? templates.find(template => `saved:${template.id}` === id) : REPLY_PRESETS[Number(id.slice(7))];
    if (!content) return;
    setDraft(expandReply(content, context));
    setDirty(false);
  }
  function edit(change: Partial<typeof draft>) {
    setDraft({ ...draft, ...change });
    setDirty(true);
  }
  async function choose(next: string) {
    if (dirty && !await confirm({ text: "Replace your edited draft? The template you chose takes its place.", yes: "Replace draft", danger: true })) return;
    setSelected(next);
    load(next);
  }
  async function reset() {
    if (await confirm({ text: "Discard your draft changes? The template text comes back.", yes: "Discard changes", danger: true })) load(selected);
  }

  return (
    <section className="form enquiry-reply" aria-label="Reply draft">
      <p className="note">Send from your email app, then mark as Contacted. Unsaved drafts are lost when you leave.</p>
      <div className="fields">
        <Label className="field">
          <span>To</span>
          <Input type="email" value={email} readOnly autoComplete="off" />
        </Label>
        <Label className="field">
          <span>Template</span>
          <NativeSelect aria-label="Template" value={selected} onChange={event => choose(event.target.value)}>
            {templates.length > 0 && (
              <NativeSelectOptGroup label="Workspace">
                {templates.map(template => <NativeSelectOption key={template.id} value={`saved:${template.id}`}>{template.name}</NativeSelectOption>)}
              </NativeSelectOptGroup>
            )}
            <NativeSelectOptGroup label="Starting points">
              {REPLY_PRESETS.map((preset, index) => <NativeSelectOption key={preset.name} value={`preset:${index}`}>{preset.name}</NativeSelectOption>)}
            </NativeSelectOptGroup>
          </NativeSelect>
        </Label>
      </div>
      <Label className="field">
        <span>Subject</span>
        <Input maxLength={200} value={draft.subject} onChange={event => edit({ subject: event.target.value })} />
      </Label>
      <Label className="field">
        <span>Message</span>
        <Textarea rows={10} maxLength={10000} value={draft.body} onChange={event => edit({ body: event.target.value })} />
      </Label>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="actions">
        {href ? (
          <Button asChild>
            <a href={href}>
              <ExternalLink size={15} aria-hidden="true" />
              Open email draft
            </a>
          </Button>
        ) : (
          <Button type="button" disabled>
            <ExternalLink size={15} aria-hidden="true" />
            Open email draft
          </Button>
        )}
        <CopyButton value={`Subject: ${draft.subject}\n\n${draft.body}`} label="Copy message" />
        <Button variant="ghost" size="icon" type="button" aria-label="Reset draft" title="Reset draft" disabled={!dirty} onClick={reset}>
          <RotateCcw size={15} aria-hidden="true" />
        </Button>
        <Link className="link reply-templates" href="/templates">Edit templates</Link>
      </div>
    </section>
  );
}
