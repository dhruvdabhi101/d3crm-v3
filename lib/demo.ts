export type DemoLead = { id: number; name: string; company: string; email: string; message: string; form: string; status: "NEW" | "CONTACTED" | "QUALIFIED" | "WON"; assignee: string; followUp: string; read: boolean };

/** A sample enquiry with its follow-up counted in days from today, so that the demo is never out of date. */
type Sample = Omit<DemoLead, "followUp"> & { followUpIn?: number };

// Fictional examples only. The public demo never connects to a workspace database.
const SAMPLES: Sample[] = [
  { id: 1, name: "Olivia Chen", company: "Fieldwork Studio", email: "olivia@example.test", message: "We’re launching a new collection next season and need a website that brings it to life. Are you available for a quick call this week?", form: "Project enquiries", status: "NEW", assignee: "Unassigned", followUpIn: 0, read: false },
  { id: 2, name: "James Wilson", company: "Northline", email: "james@example.test", message: "Our team is looking for a design partner for our new site. We’d love to see your availability and a rough proposal.", form: "Project enquiries", status: "QUALIFIED", assignee: "Alex", followUpIn: -1, read: true },
  { id: 3, name: "Priya Shah", company: "Common Ground", email: "priya@example.test", message: "We need a better booking experience for our community workshops. Could we talk through the options?", form: "Book a consultation", status: "NEW", assignee: "Alex", followUpIn: 1, read: false },
  { id: 4, name: "Noah Williams", company: "Forma Architects", email: "noah@example.test", message: "We’d like to refresh our portfolio this quarter. We have photography ready and a clear brief.", form: "Project enquiries", status: "CONTACTED", assignee: "Jamie", followUpIn: 2, read: true },
  { id: 5, name: "Amelia Reed", company: "Goodside", email: "amelia@example.test", message: "Thanks for the proposal. We’re happy to move forward with the brand and website project.", form: "Project enquiries", status: "WON", assignee: "Alex", read: true },
  { id: 6, name: "Leo Martin", company: "Morrow Coffee", email: "leo@example.test", message: "We’re opening a second location and want a simple, well-designed site. What’s your usual process?", form: "Book a consultation", status: "NEW", assignee: "Unassigned", read: false },
  { id: 7, name: "Sofia Garcia", company: "Gather", email: "sofia@example.test", message: "Could you help us bring our events programme online? We’d like to make enquiries easier for organisers.", form: "Project enquiries", status: "CONTACTED", assignee: "Jamie", followUpIn: 4, read: true },
  { id: 8, name: "Oliver Park", company: "Tandem", email: "oliver@example.test", message: "We have a product launch coming up and need a focused landing page. Our target date is next month.", form: "Project enquiries", status: "QUALIFIED", assignee: "Alex", followUpIn: 7, read: true },
];

const WEEK = [1, 0, 2, 1, 0, 3, 1];

function dayFrom(today: string, days: number) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const demoLeads = (today: string): DemoLead[] =>
  SAMPLES.map(({ followUpIn, ...lead }) => ({ ...lead, followUp: followUpIn === undefined ? "" : dayFrom(today, followUpIn) }));

export const demoWeek = (today: string) => WEEK.map((total, index) => ({ day: dayFrom(today, index - WEEK.length + 1), total }));
