import type { CSSProperties, ReactNode } from "react";
import { ARRIVAL_SLOTS, WEEKDAYS, type ResponseCohort } from "@/lib/reports";

const dayLabel = (day: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { ...options, timeZone: "UTC" });

const fullDay = (day: string) => dayLabel(day, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

const enquiries = (count: number) => `${count.toLocaleString()} ${count === 1 ? "enquiry" : "enquiries"}`;

/** A share in whole percent. Something is never written as nothing. */
export function share(part: number, whole: number) {
  if (!part || !whole) return "0%";
  const value = Math.round(part * 100 / whole);
  return value ? `${value}%` : "<1%";
}

/** Daily enquiries as columns, with the same days as a table underneath. */
export function TrendChart({ days, today }: { days: { day: string; total: number }[]; today: string }) {
  const peak = Math.max(0, ...days.map(day => day.total));
  // An even top, so that the line half way up is a whole number.
  const max = Math.max(2, Math.ceil(peak / 2) * 2);
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const busiest = days.reduce((best, day) => day.total > best.total ? day : best, days[0]);
  const ticks = [...new Set([days[0], days[Math.floor((days.length - 1) / 2)], days[days.length - 1]])];
  const summary = `${enquiries(total)} between ${dayLabel(days[0].day)} and ${dayLabel(days[days.length - 1].day)}.${busiest.total ? ` Busiest day: ${dayLabel(busiest.day)} with ${busiest.total}.` : ""}`;
  const withEnquiries = days.filter(day => day.total).reverse();
  // Today in the middle of the range has no name under it, so the fading needs a sentence.
  const todayInside = days.some(day => day.day === today) && days[days.length - 1].day !== today;
  return (
    <div className="trend">
      <figure data-numbers={days.length <= 14 ? "always" : days.length <= 31 ? "wide" : undefined}>
        <div className="trend-plot">
          <div className="trend-scale" aria-hidden="true">
            <span>{max.toLocaleString()}</span>
            <span>{(max / 2).toLocaleString()}</span>
            <span>0</span>
          </div>
          <ol
            className="trend-bars"
            role="img"
            aria-label={summary}
            data-dense={days.length > 62 ? "" : undefined}
            style={{ "--trend-count": days.length } as CSSProperties}
          >
            {days.map(day => (
              <li
                key={day.day}
                title={`${dayLabel(day.day, { weekday: "short", month: "short", day: "numeric" })}: ${enquiries(day.total)}`}
                data-partial={day.day === today ? "" : undefined}
                style={{ "--height": `${day.total / max * 100}%` } as CSSProperties}
              >
                {day.total > 0 && (
                  <>
                    <b>{day.total.toLocaleString()}</b>
                    <i />
                  </>
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className="trend-axis" aria-hidden="true">
          {ticks.map(day => <span key={day.day}>{day.day === today ? "Today" : dayLabel(day.day)}</span>)}
        </div>
        {todayInside && <figcaption className="note">The faded column is today, still counting.</figcaption>}
      </figure>
      <details>
        <summary>Show as a table</summary>
        {withEnquiries.length ? (
          <>
            <table className="chart-table">
              <thead>
                <tr>
                  <th scope="col">Day (UTC)</th>
                  <th scope="col" className="num">Enquiries</th>
                </tr>
              </thead>
              <tbody>
                {withEnquiries.map(day => (
                  <tr key={day.day}>
                    <th scope="row">{day.day === today ? "Today, so far" : fullDay(day.day)}</th>
                    <td className="num">{day.total.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="note">Days not listed had none.</p>
          </>
        ) : <p className="note">No enquiries in this period.</p>}
      </details>
    </div>
  );
}

type BarRow = { key: string; label: ReactNode; value: number; extra: ReactNode };

/** A table with a bar beside each number. The numbers say it; the bar only helps the eye. */
export function BarTable({ caption, label, count, extra, rows, whole }: {
  caption: string;
  label: string;
  count: string;
  extra: string;
  rows: BarRow[];
  /** What a full bar stands for. Left out, the longest row fills it. */
  whole?: number;
}) {
  const max = Math.max(1, whole ?? Math.max(0, ...rows.map(row => row.value)));
  return (
    <table className="bar-table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{label}</th>
          <td aria-hidden="true" />
          <th scope="col" className="num">{count}</th>
          <th scope="col" className="num">{extra}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr key={row.key}>
            <th scope="row">{row.label}</th>
            <td aria-hidden="true">
              <div className="track">
                <div style={{ width: `${row.value / max * 100}%` }} />
              </div>
            </td>
            <td className="num">{row.value.toLocaleString()}</td>
            <td className="num">{row.extra}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const cohortColumns = [
  { key: "withinHour", label: "Within 1 hr" },
  { key: "withinDay", label: "Within 24 hr" },
  { key: "reached", label: "Ever" },
  { key: "won", label: "Won" },
] as const;

/** Weekly cohorts: of the enquiries that arrived each week, the share you reached and won. */
export function ResponseCohorts({ cohorts }: { cohorts: ResponseCohort[] }) {
  return (
    <table className="cohort-table">
      <caption className="sr-only">Share of each week&apos;s enquiries contacted within 1 hour, within 24 hours, ever, and won</caption>
      <thead>
        <tr>
          <th scope="col">Week of</th>
          <th scope="col" className="num">Total</th>
          {cohortColumns.map(column => <th key={column.key} scope="col" className="num">{column.label}</th>)}
        </tr>
      </thead>
      <tbody>
        {cohorts.map(cohort => (
          <tr key={cohort.week}>
            <th scope="row">{dayLabel(cohort.week)}</th>
            <td className="num">{cohort.total.toLocaleString()}</td>
            {cohortColumns.map(column => (
              <td key={column.key} className="num" data-none={cohort[column.key] ? undefined : ""} title={`${cohort[column.key]} of ${cohort.total}`}>
                {share(cohort[column.key], cohort.total)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** When enquiries arrive: weekday by three-hour UTC slot. */
export function ArrivalHeatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(0, ...grid.flat());
  return (
    <div className="arrival">
      <table>
        <caption className="sr-only">Enquiries received by weekday and three-hour UTC time slot</caption>
        <thead>
          <tr>
            <td />
            {ARRIVAL_SLOTS.map(slot => <th key={slot} scope="col"><abbr title={`${slot} UTC`}>{slot.slice(0, 2)}</abbr></th>)}
          </tr>
        </thead>
        <tbody>
          {grid.map((row, day) => (
            <tr key={WEEKDAYS[day]}>
              <th scope="row">{WEEKDAYS[day]}</th>
              {row.map((count, slot) => (
                <td
                  key={ARRIVAL_SLOTS[slot]}
                  data-level={count ? Math.ceil(count / max * 4) : 0}
                  title={`${WEEKDAYS[day]} ${ARRIVAL_SLOTS[slot]} UTC: ${enquiries(count)}`}
                >
                  {count ? count.toLocaleString() : <span className="sr-only">0</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">Columns are three-hour blocks, starting at the hour shown (UTC).</p>
    </div>
  );
}
