import Link from "next/link";

/** The mark is drawn here, so that it never arrives later than the words beside it. */
export function Mark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--accent)" />
      <path d="M18 17h20a9 9 0 0 1 0 18H27m-9-9h20M18 47h20a9 9 0 0 0 0-18" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ href = "/dashboard" }: { href?: string }) {
  return (
    <Link className="brand" href={href} aria-label={href === "/" ? "d3CRM home" : "d3CRM dashboard"}>
      <Mark />
      <span>d3CRM</span>
    </Link>
  );
}
