import { Users } from "lucide-react";
import { ClientWorkspaceForm } from "@/components/client-workspace-form";
import { Empty, Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { switchOrganization } from "@/lib/actions/organization";
import { getCurrentContext } from "@/lib/permissions";
import { clientWorkspaces } from "@/lib/workspaces";

type Client = Awaited<ReturnType<typeof clientWorkspaces>>[number];

const day = (date: Date) => date.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" });

export default async function ClientsPage() {
  const { user, membership } = await getCurrentContext();
  const clients = await clientWorkspaces(user.id);
  const canCreate = ["OWNER", "ADMIN"].includes(membership.role);

  if (!clients.length) {
    return (
      <Page title="Clients">
        <Empty
          icon={Users}
          title="No client workspaces yet"
          hint={canCreate ? "Give each client a workspace of their own for their forms and enquiries." : "A client workspace appears here when you are added to it."}
        >
          {canCreate && <ClientWorkspaceForm />}
        </Empty>
      </Page>
    );
  }

  return (
    <Page title="Clients" count={clients.length.toLocaleString()} actions={canCreate && <ClientWorkspaceForm />}>
      <div className="clients">
        <table className="list">
          <thead>
            <tr>
              <th scope="col">Client</th>
              <th scope="col" className="client-access">Access</th>
              <th scope="col" className="num client-more">Forms</th>
              <th scope="col" className="num client-more">Enquiries</th>
              <th scope="col" className="num client-count">Unread</th>
              <th scope="col" className="num client-count">Unassigned</th>
              <th scope="col" className="num client-count">Overdue</th>
              <th scope="col" className="client-last">Last received (UTC)</th>
              <th scope="col" className="client-open">
                <span className="sr-only">Workspace</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {clients.map(client => <ClientRow key={client.organization.id} client={client} />)}
          </tbody>
        </table>
      </div>
    </Page>
  );
}

function ClientRow({ client: { organization, role, counts } }: { client: Client }) {
  const { id, name, clientWebsite } = organization;
  return (
    <tr>
      <td className="client-name">
        <strong title={name}>{name}</strong>
        {clientWebsite && (
          <small title={clientWebsite}>{clientWebsite.replace(/^https?:\/\//, "")}</small>
        )}
        <ClientSummary counts={counts} />
      </td>
      <td className="client-access">{role.charAt(0) + role.slice(1).toLowerCase()}</td>
      <td className="num client-more">
        <Count value={organization._count.forms} />
      </td>
      <td className="num client-more">
        <Count value={counts.total} />
      </td>
      <td className="num client-count">
        <Count value={counts.unread} />
      </td>
      <td className="num client-count">
        <Count value={counts.unassigned} />
      </td>
      <td className="num client-count">
        <Count value={counts.overdue} late />
      </td>
      <td className="client-last">
        {counts.lastReceived ? day(counts.lastReceived) : <span className="client-zero">No enquiries</span>}
      </td>
      <td className="client-open">
        <div>
          {role === "OWNER" && (
            <form action={switchOrganization}>
              <input name="organizationId" type="hidden" value={id} />
              <input name="destination" type="hidden" value="/settings" />
              <Button variant="ghost" aria-label={`Manage access for ${name}`}>
                <span className="wide-only">Manage access</span>
                <span className="phone-only">Access</span>
              </Button>
            </form>
          )}
          <form action={switchOrganization}>
            <input name="organizationId" type="hidden" value={id} />
            <Button variant="outline" aria-label={`Open ${name}`}>Open</Button>
          </form>
        </div>
      </td>
    </tr>
  );
}

/** A number in a column. Nothing to do stays quiet; late work is red. */
function Count({ value, late }: { value: number; late?: boolean }) {
  return <span className={value === 0 ? "client-zero" : late ? "danger" : undefined}>{value.toLocaleString()}</span>;
}

/** The counts again, in words, for when there is no room for their columns. */
function ClientSummary({ counts }: { counts: Client["counts"] }) {
  return (
    <span className="client-summary">
      {counts.total === 0 ? (
        <span>No enquiries</span>
      ) : (
        <>
          <span>{counts.unread.toLocaleString()} unread</span>
          <span>{counts.unassigned.toLocaleString()} unassigned</span>
          <span className={counts.overdue ? "danger" : undefined}>{counts.overdue.toLocaleString()} overdue</span>
        </>
      )}
    </span>
  );
}
