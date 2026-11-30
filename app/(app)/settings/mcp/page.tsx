import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { disconnectMcp } from "@/lib/actions/mcp";
import { db } from "@/lib/db";
import { manageForms, mcpResource } from "@/lib/mcp/oauth";
import { getCurrentContext } from "@/lib/permissions";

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

  return (
    <div className="page page-narrow">
      <PageHeader title="AI connections" action={<Link className="text-link" href="/settings">Back to settings</Link>} />
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error === "rate" ? "Too many requests. Wait a moment and try again." : "This connection request expired or the workspace changed. Start again in your AI app."}</AlertDescription>
        </Alert>
      )}
      <Card className="panel form-section">
        <div className="section-heading"><div><h2>Connect an AI app</h2></div></div>
        <div className="connection-form">
          <p>Add this URL as a remote MCP server in your AI app. Sign in to d3CRM and choose what the app can do in {organization.name}.</p>
          <p><code>{url}</code></p>
          <CopyButton value={url} label="Copy server URL" />
        </div>
      </Card>
      <Card className="panel form-section">
        <div className="section-heading"><div><h2>Connected apps</h2></div></div>
        {connections.length === 0 ? (
          <div className="connection-form"><p>You have no connected AI apps in this workspace.</p></div>
        ) : (
          <div className="delivery-list">
            {connections.map(connection => (
              <div key={connection.id}>
                <span>
                  <strong>{connection.client.name}</strong>
                  <small>{connection.accessUntil
                    ? canManage && connection.canManage ? "Can view and manage forms" : "Can view forms"
                    : "Waiting for the AI app to connect"}</small>
                </span>
                <form action={disconnectMcp}>
                  <input type="hidden" name="id" value={connection.id} />
                  <Button
                    className="button button-secondary button-small"
                    variant="outline"
                    aria-label={`Disconnect ${connection.client.name}`}
                  >
                    Disconnect
                  </Button>
                </form>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
