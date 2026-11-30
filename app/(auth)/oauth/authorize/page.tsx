import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { authorizationClient } from "@/lib/mcp/clients";
import { sealConsent } from "@/lib/mcp/grants";
import { authorizationCallback, codeChallenge, formsScope, manageForms, registeredRedirect, validResource } from "@/lib/mcp/oauth";
import { getCurrentContext } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { RequestError, requestIp } from "@/lib/security";
import { approveMcp } from "@/lib/actions/mcp";

const querySchema = z.object({
  client_id: z.string().min(1).max(2048),
  redirect_uri: z.string().min(1).max(2048),
  response_type: z.string().max(30),
  code_challenge: z.string().max(200).optional(),
  code_challenge_method: z.string().max(30).optional(),
  resource: z.string().max(2048).optional(),
  scope: z.string().max(200).optional(),
  state: z.string().max(2048).optional(),
});

function AuthorizationError({ message }: { message: string }) {
  return (
    <section className="auth-card">
      <div className="auth-heading"><h1>Couldn’t connect</h1></div>
      <p>{message}</p>
      <Link href="/settings/mcp">Open AI connections</Link>
    </section>
  );
}

export default async function McpAuthorizePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = querySchema.safeParse(await searchParams);
  if (!query.success) return <AuthorizationError message="The connection request is incomplete. Start again in your AI app." />;
  const input = query.data;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) if (value !== undefined) params.set(key, value);
  const context = await getCurrentContext(`/oauth/authorize?${params}`);
  try {
    await rateLimit("mcp-authorize", requestIp(await headers()), 120, 60);
    await rateLimit("mcp-authorize-user", context.user.id, 30, 60);
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    return <AuthorizationError message={error.message} />;
  }
  const client = await authorizationClient(input.client_id);
  if (!client || !registeredRedirect(input.redirect_uri, client.redirectUris)) {
    return <AuthorizationError message="d3CRM couldn’t verify the AI app’s return address. Start again in your AI app." />;
  }
  const challenge = codeChallenge.safeParse(input.code_challenge);
  const error = input.response_type !== "code" ? "unsupported_response_type"
    : !validResource(input.resource ?? null) ? "invalid_target"
    : input.scope && input.scope !== formsScope ? "invalid_scope"
    : !challenge.success || input.code_challenge_method !== "S256" ? "invalid_request"
    : null;
  if (error || !challenge.success) redirect(authorizationCallback(input.redirect_uri, input.state, { error: error ?? "invalid_request" }));

  const consent = sealConsent({
    membershipId: context.membership.id,
    sessionVersion: context.session.user.sessionVersion,
    clientId: client.id,
    clientName: client.name,
    redirectUri: input.redirect_uri,
    challenge: challenge.data,
    state: input.state,
  });
  const canManage = manageForms(context.membership.role, Boolean(context.user.emailVerifiedAt));
  return (
    <section className="auth-card">
      <div className="auth-heading">
        <h1>Connect an AI app</h1>
        <p>Allow <strong>{client.name}</strong> ({new URL(input.redirect_uri).host}) to access forms in <strong>{context.organization.name}</strong>.</p>
      </div>
      <form className="auth-form" action={approveMcp}>
        <input type="hidden" name="consent" value={consent} />
        <label className="field">
          <span>Form access</span>
          <select className="input" name="access" defaultValue="read">
            <option value="read">View forms</option>
            {canManage && <option value="manage">View and manage forms</option>}
          </select>
        </label>
        <p>To connect a different workspace, switch workspaces in d3CRM and start again. You can disconnect the app in Settings.</p>
        <Button name="decision" value="allow" className="button button-primary button-wide">Allow access</Button>
        <Button name="decision" value="deny" variant="outline" className="button button-secondary button-wide">Cancel</Button>
      </form>
    </section>
  );
}
