import Link from "next/link";

type Entry = { href: string; title: string; text: string; action: string };

/** Pages to choose from, one thin line between each. */
export function IndexList({ entries }: { entries: Entry[] }) {
  return (
    <div className="site-index">
      {entries.map(({ href, title, text, action }) => (
        <article key={href}>
          <h2>
            <Link href={href}>{title}</Link>
          </h2>
          <div>
            <p>{text}</p>
            <Link className="link" href={href}>
              {action}
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
