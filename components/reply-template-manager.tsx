"use client";

import { Mail, Plus } from "lucide-react";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { Empty } from "@/components/page";
import { useConfirm } from "@/components/ui-providers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { deleteReplyTemplate, upsertReplyTemplate, type ReplyTemplateState } from "@/lib/actions/reply-templates";
import { REPLY_PRESETS, REPLY_VARIABLES, type ReplyContent } from "@/lib/replies";

export type SavedReplyTemplate = { id: string; name: string; subject: string; body: string; updatedAt: string };

const BLANK: ReplyContent = { name: "", subject: "", body: "" };
const same = (a: ReplyContent, b: ReplyContent) => a.name === b.name && a.subject === b.subject && a.body === b.body;

export function ReplyTemplateList({ templates, canAdmin, limit }: { templates: SavedReplyTemplate[]; canAdmin: boolean; limit: number }) {
  if (!templates.length) {
    return (
      <Empty
        icon={Mail}
        title="No reply templates yet"
        hint={canAdmin ? "Save the replies you write often, then pick one when you answer an enquiry." : "An owner or admin can add the replies your team writes often."}
      >
        {canAdmin && <NewTemplate />}
      </Empty>
    );
  }
  return (
    <>
      {templates.length >= limit && canAdmin && (
        <p className="template-full">
          You have {limit} templates, the most a workspace can have. Remove one to add another.
        </p>
      )}
      <ul aria-label="Reply templates">
        {templates.map(template => (
          <li key={template.id}>
            <TemplateRow template={template} canAdmin={canAdmin} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function NewTemplate({ full = false }: { full?: boolean }) {
  return (
    <TemplatePanel
      title="New template"
      trigger={
        <Button disabled={full}>
          <Plus size={15} aria-hidden="true" />
          New template
        </Button>
      }
    />
  );
}

function TemplateRow({ template, canAdmin }: { template: SavedReplyTemplate; canAdmin: boolean }) {
  const trigger = (
    <button type="button" className="template-row">
      <strong>{template.name}</strong>
      <span className="template-words">
        <span>{template.subject}</span>
        <small>{template.body.replace(/\s+/g, " ").slice(0, 160)}</small>
      </span>
    </button>
  );
  if (canAdmin) return <TemplatePanel title={template.name} template={template} trigger={trigger} />;
  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>{template.name}</SheetTitle>
        </SheetHeader>
        <dl className="sheet-body template-read">
          <div>
            <dt>Subject</dt>
            <dd>{template.subject}</dd>
          </div>
          <div>
            <dt>Message</dt>
            <dd>{template.body}</dd>
          </div>
        </dl>
      </SheetContent>
    </Sheet>
  );
}

/** The side panel that writes a new template or changes a saved one. */
function TemplatePanel({ title, template, trigger }: { title: string; template?: SavedReplyTemplate; trigger: React.ReactNode }) {
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const dirty = useRef(false);
  const busy = useRef(false);

  async function change(next: boolean) {
    if (!next) {
      if (busy.current) return;
      if (dirty.current && !await confirm({ text: "Discard your changes? What you typed will be lost.", yes: "Discard changes", danger: true })) return;
    }
    dirty.current = false;
    setOpen(next);
  }

  return (
    <Sheet open={open} onOpenChange={change}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="sheet-body">
          <TemplateEditor
            template={template}
            onDirtyChange={value => { dirty.current = value; }}
            onBusyChange={value => { busy.current = value; }}
            onDone={() => { dirty.current = false; setOpen(false); }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}

type EditorProps = {
  template?: SavedReplyTemplate;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
};

function TemplateEditor({ template, onDirtyChange, onBusyChange, onDone }: EditorProps) {
  const confirm = useConfirm();
  // What the panel opened with. A later refresh must not look like the person's own edit.
  const [start] = useState(() => ({ content: template ?? BLANK, version: template?.updatedAt ?? "" }));
  const [content, setContent] = useState<ReplyContent>({ name: start.content.name, subject: start.content.subject, body: start.content.body });
  const [preset, setPreset] = useState("");
  const [variable, setVariable] = useState<string>(REPLY_VARIABLES[0]);
  const [target, setTarget] = useState<"subject" | "body">("body");
  const [error, setError] = useState("");
  const [working, setWorking] = useState<"save" | "remove">();
  const [, startTransition] = useTransition();
  const lock = useRef(false);
  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  function write(next: ReplyContent) {
    setContent(next);
    onDirtyChange(!same(next, start.content));
  }

  async function choosePreset(index: string) {
    const current = preset === "" ? BLANK : REPLY_PRESETS[Number(preset)];
    if (!same(content, current) && !await confirm({ text: "Replace what you typed? The starting point takes its place.", yes: "Replace text" })) return;
    setPreset(index);
    write(index === "" ? BLANK : REPLY_PRESETS[Number(index)]);
  }

  /**
   * Both actions send back the new list. Closing inside the same transition means the
   * panel goes away only when the list behind it is up to date.
   */
  function send(kind: "save" | "remove", action: () => Promise<ReplyTemplateState>, done: string, failed: string) {
    if (lock.current) return;
    lock.current = true;
    onBusyChange(true);
    setWorking(kind);
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if (result.error) {
          setError(result.error);
          return;
        }
        toast(done);
        startTransition(onDone);
      } catch {
        setError(failed);
      } finally {
        lock.current = false;
        onBusyChange(false);
        setWorking(undefined);
      }
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    send("save", () => upsertReplyTemplate({}, data), "Template saved.", "Could not save the template. Try again.");
  }

  async function remove() {
    if (!template || !await confirm({ text: `Remove the template “${template.name}”? Existing enquiries will not change.`, yes: "Remove template", danger: true })) return;
    const data = new FormData();
    data.set("id", template.id);
    data.set("updatedAt", start.version);
    send("remove", () => deleteReplyTemplate(data), "Template removed.", "Could not remove the template. Try again.");
  }

  function insertVariable() {
    const element = target === "subject" ? subjectRef.current : bodyRef.current;
    const current = content[target];
    const from = element?.selectionStart ?? current.length;
    const to = element?.selectionEnd ?? from;
    const token = `{{${variable}}}`;
    const next = current.slice(0, from) + token + current.slice(to);
    if (next.length > (target === "subject" ? 200 : 5000)) {
      setError(`The ${target === "subject" ? "subject" : "message"} has no room for this. Shorten it first.`);
      return;
    }
    setError("");
    write({ ...content, [target]: next });
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(from + token.length, from + token.length);
    });
  }

  return (
    <form onSubmit={submit} aria-busy={Boolean(working)}>
      <input type="hidden" name="id" value={template?.id ?? ""} />
      <input type="hidden" name="updatedAt" value={start.version} />
      <fieldset className="form" disabled={Boolean(working)}>
        {!template && (
          <Label className="field">
            <span>Starting point</span>
            <NativeSelect aria-label="Starting point" value={preset} onChange={event => choosePreset(event.target.value)}>
              <NativeSelectOption value="">Blank template</NativeSelectOption>
              {REPLY_PRESETS.map((item, index) => (
                <NativeSelectOption key={item.name} value={index}>{item.name}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Label>
        )}
        <Label className="field">
          <span>Name</span>
          <Input name="name" required maxLength={60} value={content.name} onChange={event => write({ ...content, name: event.target.value })} />
        </Label>
        <Label className="field">
          <span>Subject</span>
          <Input ref={subjectRef} name="subject" required maxLength={200} value={content.subject} onFocus={() => setTarget("subject")} onChange={event => write({ ...content, subject: event.target.value })} />
        </Label>
        <Label className="field">
          <span>Message</span>
          <Textarea ref={bodyRef} name="body" required rows={12} maxLength={5000} value={content.body} onFocus={() => setTarget("body")} onChange={event => write({ ...content, body: event.target.value })} />
        </Label>
        <div className="template-variables">
          <Label className="field">
            <span>Variable</span>
            <NativeSelect aria-label="Template variable" aria-describedby="variable-note" value={variable} onChange={event => setVariable(event.target.value)}>
              {REPLY_VARIABLES.map(value => (
                <NativeSelectOption key={value} value={value}>{`{{${value}}}`}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Label>
          <Button variant="outline" type="button" onClick={insertVariable}>
            Insert into {target === "subject" ? "subject" : "message"}
          </Button>
          <small id="variable-note">Each variable is filled in from the enquiry when you use the template.</small>
        </div>
        {error && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="spread">
          <Button type="submit">
            <span className="button-label">
              <span aria-hidden="true" className="button-label-size">Save template</span>
              <span>{working === "save" ? "Saving…" : "Save template"}</span>
            </span>
          </Button>
          {template && (
            <Button variant="destructive" type="button" onClick={remove}>
              {working === "remove" ? "Removing…" : "Remove template"}
            </Button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
