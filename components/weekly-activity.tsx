import Link from "next/link";
import { Group } from "@/components/page";
import { Button } from "@/components/ui/button";

type WeeklyActivityProps = { days: { day: string; total: number }[]; total: number; won: number; demo?: boolean };

export function WeeklyActivity({ days, total, won, demo = false }: WeeklyActivityProps) {
  const max = Math.max(1, ...days.map(day => day.total));
  const last = days.at(-1)?.day;
  return (
    <Group
      title={demo ? "Sample week" : "Last 7 days"}
      count={demo ? undefined : "UTC"}
      action={!demo && <Button asChild variant="ghost"><Link href={`/reports?from=${days[0]?.day ?? ""}&to=${last ?? ""}`}>Reports</Link></Button>}
    >
      <div className="week">
        <div className="week-sum">
          <span className="metric">{total.toLocaleString()}</span>
          <span className="muted">{total === 1 ? "enquiry" : "enquiries"} received</span>
          <span className="muted">{won.toLocaleString()} won</span>
        </div>
        <ol>
          {days.map(({ day, total: count }) => (
            <li key={day} data-none={count ? undefined : ""} data-now={!demo && day === last ? "" : undefined}>
              <b aria-hidden="true">{count}</b>
              <div className="week-track"><i style={{ height: `${count / max * 100}%` }} /></div>
              <span aria-hidden="true">{!demo && day === last ? "Today" : new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { weekday: "short", timeZone: "UTC" })}</span>
              <span className="sr-only">{day}: {count} enquiries</span>
            </li>
          ))}
        </ol>
      </div>
    </Group>
  );
}
