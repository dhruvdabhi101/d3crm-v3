"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const links = [
  { href: "/features", label: "The product" },
  { href: "/compare", label: "Compare" },
  { href: "/guides", label: "Guides" },
  { href: "/tools", label: "Free tools" },
  { href: "/demo", label: "Try the demo" },
];

/** The phone menu also names each tool, one step below "Free tools". */
const tools = [
  { href: "/tools/campaign-url-builder", label: "Campaign URL builder" },
  { href: "/tools/form-launch-checklist", label: "Form launch checklist" },
];

function useCurrent() {
  const path = usePathname();
  return (href: string) => {
    if (path === href) return "page" as const;
    return path.startsWith(`${href}/`) ? ("true" as const) : undefined;
  };
}

function MenuSheet() {
  const [open, setOpen] = useState(false);
  const current = useCurrent();
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="site-menu" aria-label="Open navigation">
          <Menu size={18} aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>d3CRM</SheetTitle>
          <SheetDescription className="sr-only">Product, resources, and account links</SheetDescription>
        </SheetHeader>
        <nav className="site-menu-links" aria-label="Mobile navigation">
          {links.map(({ href, label }) => (
            <div key={href}>
              <Link href={href} aria-current={current(href)} onClick={close}>
                {label}
              </Link>
              {href === "/tools" &&
                tools.map((tool) => (
                  <Link key={tool.href} className="site-menu-sub" href={tool.href} aria-current={current(tool.href)} onClick={close}>
                    {tool.label}
                  </Link>
                ))}
            </div>
          ))}
          <div>
            <Link href="/sign-in" onClick={close}>
              Sign in
            </Link>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

/** On the home page the filled button is the demo, so the one up here stays quiet. */
export function SiteHeader({ quiet = false }: { quiet?: boolean }) {
  const current = useCurrent();
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <Brand href="/" />
        <nav aria-label="Main navigation">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={current(href)}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="site-account">
          <Button asChild variant="outline" className="site-signin">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild variant={quiet ? "outline" : "default"}>
            <Link href="/sign-up">Get started</Link>
          </Button>
          <MenuSheet />
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        <Link href="/">d3CRM</Link> is made by <a href="https://d3tech.agency">d3tech</a> in Gujarat.
      </p>
      <nav aria-label="Footer">
        <Link href="/features">Product</Link>
        <Link href="/demo">Demo</Link>
        <Link href="/guides">Guides</Link>
        <Link href="/compare">Compare</Link>
        <Link href="/tools">Free tools</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/data-processing">Data processing</Link>
      </nav>
    </footer>
  );
}
