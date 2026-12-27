"use client";

import { Activity, CalendarDays, ChartNoAxesCombined, FileInput, Inbox, LayoutDashboard, LogOut, Mail, Menu, Search, Settings, Users } from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Brand } from "@/components/brand";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { openSearch } from "@/components/workspace-search";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";

type Item = { href: string; label: string; icon: typeof Inbox; admin?: boolean };

const GROUPS: { label: string; title: boolean; items: Item[] }[] = [
  {
    label: "Daily work",
    title: false,
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/submissions", label: "Inbox", icon: Inbox },
      { href: "/follow-ups", label: "Follow-ups", icon: CalendarDays },
    ],
  },
  {
    label: "Workspace",
    title: true,
    items: [
      { href: "/forms", label: "Forms", icon: FileInput },
      { href: "/clients", label: "Clients", icon: Users },
      { href: "/templates", label: "Reply templates", icon: Mail },
      { href: "/reports", label: "Reports", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "Manage",
    title: true,
    items: [
      { href: "/activity", label: "Activity", icon: Activity, admin: true },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];
/** On a phone these stay in reach of the thumb. Everything is under Menu. */
const NEAR = GROUPS.flatMap(group => group.items).slice(0, 4);

type AppNavProps = {
  user: { name: string; email: string };
  organizationId: string;
  organizations: { id: string; name: string; role: string }[];
  canAdmin: boolean;
};

export function AppNav({ user, organizationId, organizations, canAdmin }: AppNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const link = ({ href, label, icon: Icon }: Item, size: number) => (
    <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>
      <Icon size={size} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </Link>
  );
  const groups = (size: number) => GROUPS.map(group => (
    <div key={group.label} role="group" aria-label={group.label}>
      {group.title && <h2>{group.label}</h2>}
      {group.items.filter(item => !item.admin || canAdmin).map(item => link(item, size))}
    </div>
  ));
  const role = organizations.find(item => item.id === organizationId)?.role.toLowerCase();
  const account = (
    <>
      <div className="who" title={user.email}>{user.name}{role && <span> · {role}</span>}</div>
      <button type="button" onClick={() => signOut({ callbackUrl: "/sign-in" })}>
        <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
        Sign out
      </button>
    </>
  );

  return (
    <>
      <aside className="rail" aria-label="Workspace">
        <Brand />
        <WorkspaceSwitcher currentId={organizationId} organizations={organizations} />
        <button type="button" className="find" onClick={openSearch} aria-label="Search workspace">
          <Search size={16} strokeWidth={1.75} aria-hidden="true" />
          Search
          <kbd>⌘K</kbd>
        </button>
        <nav aria-label="Primary navigation">{groups(16)}</nav>
        <footer>{account}</footer>
      </aside>
      <nav className="dock" aria-label="Quick navigation">
        {NEAR.map(item => link(item, 20))}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger aria-current={NEAR.some(item => pathname.startsWith(item.href)) ? undefined : "page"}>
            <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
            Menu
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Your workspace</SheetTitle>
              <SheetDescription className="sr-only">Every part of your workspace, search and sign out</SheetDescription>
            </SheetHeader>
            <div className="more">
              <WorkspaceSwitcher currentId={organizationId} organizations={organizations} />
              <button type="button" onClick={() => { setOpen(false); openSearch(); }}>
                <Search size={20} strokeWidth={1.75} aria-hidden="true" />
                Search
              </button>
              <nav aria-label="All pages">{groups(20)}</nav>
              <footer>{account}</footer>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </>
  );
}
