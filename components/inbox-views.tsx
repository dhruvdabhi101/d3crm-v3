"use client";

import { BookmarkPlus, ListFilter, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useConfirm } from "@/components/ui-providers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { createInboxView, deleteInboxView } from "@/lib/actions/inbox";
import { inboxLink, type InboxFilters } from "@/lib/inbox-filters";

const MOST_VIEWS = 20;

type SavedView = { id: string; name: string; filters: InboxFilters };

/** On a phone the line is longer than the screen, and the chosen view must not be out of sight. */
function useChosenInSight<T extends HTMLElement>(current: string) {
  const line = useRef<T>(null);
  useEffect(() => {
    const chosen = line.current?.querySelector<HTMLElement>("[aria-current]");
    if (line.current && chosen) line.current.scrollLeft = chosen.offsetLeft - (line.current.clientWidth - chosen.offsetWidth) / 2;
  }, [current]);
  return line;
}

export function JumpLine({ label, current, children }: { label: string; current: string; children: ReactNode }) {
  const line = useChosenInSight<HTMLElement>(current);
  return (
    <nav className="jump jump-line" aria-label={label} ref={line}>
      {children}
    </nav>
  );
}

/** The ways to look at the inbox in one line: ours first, then the ones this person saved. */
export function InboxViews({ views, filters, children }: { views: SavedView[]; filters: InboxFilters; children: ReactNode }) {
  const confirm = useConfirm();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const current = JSON.stringify(filters);
  const line = useChosenInSight<HTMLDivElement>(current);

  async function remove(view: SavedView) {
    if (!await confirm({ text: `Remove the saved view "${view.name}"? No enquiry will be deleted.`, yes: "Remove view", danger: true })) return;
    setRemoving(true);
    setError("");
    try {
      const result = await deleteInboxView(view.id);
      if (result.error) setError(result.error);
      else toast("View removed.");
    } catch {
      setError("Could not remove the view. Try again.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <>
      <div className="inbox-views">
        <div className="jump" ref={line}>
          {children}
          {views.length > 0 && (
            <section className="saved-views" aria-label="Saved inbox views">
              {views.map(view => (
                <div className="saved-view" key={view.id}>
                  <a href={inboxLink(view.filters)} title={view.name} aria-current={JSON.stringify(view.filters) === current ? "page" : undefined}>
                    <span>{view.name}</span>
                  </a>
                  <button type="button" aria-label={`Remove ${view.name}`} title={`Remove ${view.name}`} disabled={removing} onClick={() => remove(view)}>
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </section>
          )}
        </div>
        <SaveView filters={filters} full={views.length >= MOST_VIEWS} />
      </div>
      {error && (
        <Alert variant="destructive" className="inbox-problem">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </>
  );
}

function SaveView({ filters, full }: { filters: InboxFilters; full: boolean }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const saving = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const data = new FormData(event.currentTarget);
    saving.current = true;
    setPending(true);
    setError("");
    try {
      const result = await createInboxView({}, data);
      if (result.error) setError(result.error);
      else {
        setOpen(false);
        toast("View saved.");
      }
    } catch {
      setError("Could not save the view. Try again.");
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={next => { setOpen(next); setError(""); }}>
      <SheetTrigger asChild>
        <Button variant="ghost" className="save-current-view" aria-label="Save current view" title="Save current view">
          <BookmarkPlus size={15} aria-hidden="true" />
          <span className="wide-only">Save view</span>
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Save this view</SheetTitle>
          <SheetDescription className="sr-only">Give the search, filters and order you see now a name</SheetDescription>
        </SheetHeader>
        <div className="sheet-body">
          {full ? (
            <p>You have {MOST_VIEWS} saved views, which is the most one person can keep. Remove one to save another.</p>
          ) : (
            <form className="form" onSubmit={submit} aria-busy={pending}>
              <input type="hidden" name="filters" value={JSON.stringify(filters)} />
              <Label className="field">
                <span>View name</span>
                <Input name="name" required maxLength={60} placeholder="My follow-ups" aria-describedby="view-name-hint" />
                <small id="view-name-hint">Keeps the search, filters, order and layout you see now. Only you see your views.</small>
              </Label>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="actions">
                <Button disabled={pending}>{pending ? "Saving..." : "Save view"}</Button>
              </div>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** On a phone the filters wait behind a button. On a computer they always stand in the toolbar. */
export function InboxFilterPanel({ count, children }: { count: number; children: ReactNode }) {
  const toggle = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  // The browser opens it by itself, so a quick thumb may have been here before this ran.
  useEffect(() => setOpen(Boolean(toggle.current?.open)), []);

  return (
    <>
      <details className="inbox-filter-toggle" ref={toggle} onToggle={event => setOpen(event.currentTarget.open)}>
        <summary className="btn" role="button" aria-expanded={open} aria-controls="inbox-filters">
          <ListFilter size={15} aria-hidden="true" />
          Filters
          {count > 0 && <span className="count">{count}</span>}
        </summary>
      </details>
      <div className="inbox-filters" id="inbox-filters">
        {children}
      </div>
    </>
  );
}
