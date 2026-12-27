import { CopyButton } from "@/components/copy-button";
import { Group, Page, Row } from "@/components/page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { disconnectMcp } from "@/lib/actions/mcp";
import { db } from "@/lib/db";
import { manageForms, mcpResource } from "@/lib/mcp/oauth";
import { getCurrentContext } from "@/lib/permissions";

export const metadata = { title: "AI connections" };

export default async function McpSettingsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { organization, membership, session, user } = await getCurrentContext();
  const { error } = await searchParams;
  const url = mcpResource();
  const canManage = manageForms(membership.role, Boolean(user.emailVerifiedAt));
  const connections = await db.mcpConnection.findMany({
    where: { membershipId: membership.id, sessionVersion: session.user.sessionVersion, expiresAt: { gt: new Date() } },
    select: { id: true, canManage: true, accessUntil: true, client: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  function access(connection: (typeof connections)[number]) {
    if (!connection.accessUntil) return "Waiting for the AI app to connect";
    return canManage && connection.canManage ? "Can view and manage forms" : "Can view forms";
  }

  return (
    <Page title="AI connections" back={{ href: "/settings", label: "Settings" }} layout="narrow">
      <div className="settings">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error === "rate" ? "Too many requests. Wait a moment and try again." : "This connection request expired or the workspace changed. Start again in your AI app."}</AlertDescription>
          </Alert>
        )}
        <Group title="Connect an AI app">
          <div className="pad">
            <p>Add this URL as a remote MCP server in your AI app. Sign in to d3CRM and choose what the app can do in {organization.name}.</p>
            <code className="code">{url}</code>
            <CopyButton value={url} label="Copy server URL" primary />
          </div>
        </Group>
        <Group
          title="Connected apps"
          count={connections.length || undefined}
          hint={connections.length ? undefined : "You have no connected AI apps in this workspace. Add the server URL above to an AI app to connect one."}
        >
          {connections.map(connection => (
            <Row key={connection.id} title={connection.client.name} sub={access(connection)}>
              <form action={disconnectMcp} className="form">
                <input type="hidden" name="id" value={connection.id} />
                <Button variant="destructive" aria-label={`Disconnect ${connection.client.name}`}>Disconnect</Button>
              </form>
            </Row>
          ))}
        </Group>
      </div>
    </Page>
  );
}
