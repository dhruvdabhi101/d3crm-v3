import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type PageProps = {
  title: string;
  count?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  /** Rows run edge to edge unless the page is prose, a form or a dashboard. */
  layout?: "padded" | "narrow";
  children: ReactNode;
};

/** The bar at the top of every screen: where you are, how many, and what you can do. */
export function Page({ title, count, back, actions, layout, children }: PageProps) {
  return (
    <>
      <header className="bar">
        <div className="crumb">
          {back && (
            <>
              <Link href={back.href}>{back.label}</Link>
              <ChevronRight size={14} aria-hidden="true" />
            </>
          )}
          <h1 title={title}>{title}</h1>
          {count !== undefined && <span className="count">{count}</span>}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </header>
      <div className={`content ${layout ?? ""}`}>{children}</div>
    </>
  );
}

type GroupProps = {
  title: string;
  id?: string;
  count?: ReactNode;
  action?: ReactNode;
  /** Said when there are no rows: what will appear here, or how to add the first. */
  hint?: ReactNode;
  children?: ReactNode;
};

/** A titled list of rows. */
export function Group({ title, id, count, action, hint, children }: GroupProps) {
  return (
    <section className="group" id={id} aria-label={title}>
      <header>
        <h2>{title}</h2>
        {count !== undefined && <span className="count">{count}</span>}
        {action}
      </header>
      {hint && <p className="hint">{hint}</p>}
      {children}
    </section>
  );
}

type RowProps = { title: string; sub?: ReactNode; href?: string; icon?: ReactNode; children?: ReactNode };

/** One line of a list. What stands on the right goes in as children. */
export function Row({ title, sub, href, icon, children }: RowProps) {
  return (
    <div className="entry">
      {icon && <span className="mark">{icon}</span>}
      <div className="what">
        {href ? <Link href={href}>{title}</Link> : <strong>{title}</strong>}
        {sub && <small>{sub}</small>}
      </div>
      {children && <div className="meta">{children}</div>}
    </div>
  );
}

/** A list or screen with nothing on it yet: what belongs here and the one next step. */
export function Empty({ icon: Icon, title, hint, children }: { icon: LucideIcon; title: string; hint: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Icon size={28} strokeWidth={1.4} aria-hidden="true" />
      <h2>{title}</h2>
      <p>{hint}</p>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

export function Props({ children }: { children: ReactNode }) {
  return <dl className="props">{children}</dl>;
}

/** One fact. Left out when there is nothing to say, unless `none` says what is missing. */
export function Prop({ label, none, children }: { label: string; none?: string; children?: ReactNode }) {
  if (!children && !none) return null;
  return (
    <>
      <dt>{label}</dt>
      <dd>{children || <span className="muted">{none}</span>}</dd>
    </>
  );
}

export function Figures({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <div className="figures">
      {items.map(([label, value]) => (
        <div key={label}>
          <span className="muted">{label}</span>
          <span className="metric">{value}</span>
        </div>
      ))}
    </div>
  );
}

export function Pager({ page, pages, link, children }: { page: number; pages: number; link: (page: number) => string; children?: ReactNode }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <span>
        Page {page} of {pages}
        {children}
      </span>
      {page > 1 && <Link className="btn" href={link(page - 1)}>Previous</Link>}
      {page < pages && <Link className="btn" href={link(page + 1)}>Next</Link>}
    </nav>
  );
}
