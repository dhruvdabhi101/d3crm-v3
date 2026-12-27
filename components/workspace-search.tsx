"use client";

import { useEffect, useState } from "react";
import { CalendarDays, FileInput, Inbox, LayoutDashboard, Plus } from "lucide-react";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { SearchResult } from "@/lib/workspace-search";

const OPEN = "d3crm:search";
/** Opens the search box from anywhere in the workspace. */
export const openSearch = () => window.dispatchEvent(new Event(OPEN));

export function WorkspaceSearch({ canAdmin }: { canAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(current => !current);
        setQuery("");
      }
    };
    const show = () => { setQuery(""); setOpen(true); };
    document.addEventListener("keydown", press);
    window.addEventListener(OPEN, show);
    return () => {
      document.removeEventListener("keydown", press);
      window.removeEventListener(OPEN, show);
    };
  }, []);

  useEffect(() => {
    if (!open || query.trim().length < 2) { setResults([]); setLoading(false); setError(""); return; }
    const controller = new AbortController();
    setLoading(true);
    setResults([]);
    setError("");
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal, cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Search is unavailable. Try again.");
        if (!Array.isArray(data.results)) throw new Error("Search is unavailable. Try again.");
        if (!controller.signal.aborted) setResults(data.results);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Search is unavailable. Try again.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, open]);

  const shortcuts = [
    { title: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { title: "Inbox", href: "/submissions", icon: Inbox },
    { title: "Follow-ups", href: "/follow-ups", icon: CalendarDays },
    ...(canAdmin ? [{ title: "Create form", href: "/forms/new", icon: Plus }] : []),
  ];
  const said = loading ? "Searching…" : error || (results.length ? `${results.length} ${results.length === 1 ? "result" : "results"}` : "No matching enquiries or forms");

  return (
    <Dialog open={open} onOpenChange={next => { setOpen(next); if (!next) setQuery(""); }}>
      <DialogContent className="search" showCloseButton={false}>
        <DialogTitle className="sr-only">Search workspace</DialogTitle>
        <DialogDescription className="sr-only">Search enquiries and forms, or jump to a workspace page.</DialogDescription>
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Search enquiries and forms…" maxLength={120} aria-label="Search enquiries and forms" />
          <CommandList aria-busy={loading}>
            {query.trim().length < 2 ? (
              <CommandGroup heading="Go to">
                {shortcuts.map(({ title, href, icon: Icon }) => (
                  <CommandItem key={href} value={href} onSelect={() => window.location.assign(href)}>
                    <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                    {title}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : (
              <>
                <p className="search-said" role="status">{said}</p>
                <CommandGroup>
                  {results.map(result => {
                    const Icon = result.kind === "form" ? FileInput : Inbox;
                    return (
                      <CommandItem value={`${result.kind}:${result.id}`} key={`${result.kind}:${result.id}`} onSelect={() => window.location.assign(result.href)}>
                        <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span className="search-found">
                          <strong>{result.title}</strong>
                          <small>{result.detail}</small>
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </>
            )}
          </CommandList>
          <div className="search-keys" aria-hidden="true">
            <span><kbd>↑</kbd> <kbd>↓</kbd> Choose</span>
            <span><kbd>↵</kbd> Open</span>
            <span><kbd>esc</kbd> Close</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
