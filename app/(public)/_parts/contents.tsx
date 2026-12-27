/** The list of a page's sections. Every id here must be on a section of the same page. */
export function Contents({ items, across = false }: { items: { id: string; title: string }[]; across?: boolean }) {
  return (
    <nav className={across ? "site-contents site-contents-across" : "site-contents"} aria-label="On this page">
      <strong>On this page</strong>
      <ol>
        {items.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`}>{title}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
