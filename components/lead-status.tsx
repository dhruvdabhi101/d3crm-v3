import type { LeadStatus as Status } from "@prisma/client";
import { statusLabel } from "@/lib/leads";

/** How full the circle is. Won, lost and spam are drawn as closed marks. */
const LOOK: Record<Status, { colour: string; share?: number; mark?: string }> = {
  NEW: { colour: "var(--faint)" },
  CONTACTED: { colour: "#c27a12", share: 0.5 },
  QUALIFIED: { colour: "var(--accent)", share: 0.75 },
  WON: { colour: "var(--green)", mark: "m4.4 7.2 1.8 1.8 3.5-3.7" },
  LOST: { colour: "var(--faint)", mark: "m5 5 4 4m0-4-4 4" },
  SPAM: { colour: "var(--faint)", mark: "M4.4 7h5.2" },
};

export function LeadStatusIcon({ status }: { status: Status }) {
  const { colour, share, mark } = LOOK[status];
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ color: colour }}>
      <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5" fill={mark ? "currentColor" : "none"} strokeDasharray={status === "NEW" ? "1.6 2.17" : undefined} />
      {/* A ring this thick reads as a filled slice. */}
      {share && <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="4" strokeDasharray={`${share * 4 * Math.PI} 99`} transform="rotate(-90 7 7)" />}
      {mark && <path d={mark} stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

/** Where an enquiry stands. The words say it, and the circle fills up as it moves on. */
export function LeadStatus({ status }: { status: Status }) {
  return (
    <span className="stage" data-status={status}>
      <LeadStatusIcon status={status} />
      {statusLabel(status)}
    </span>
  );
}
