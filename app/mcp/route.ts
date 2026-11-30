import { createMcpHandler, hostHeaderValidationResponse } from "@modelcontextprotocol/server";
import { z } from "zod";
import { authenticateMcp } from "@/lib/mcp/grants";
import { formsScope, mcpResource, noStore, oauthError, resourceMetadataUrl } from "@/lib/mcp/oauth";
import { workspaceAccess, workspaceServer } from "@/lib/mcp/tools";
import { rateLimit } from "@/lib/rate-limit";
import { appUrl, readText, RequestError } from "@/lib/security";

const maxAuthenticatedBody = 2 * 1024 * 1024;
const handler = createMcpHandler(
  ({ authInfo }) => workspaceServer(authInfo ? workspaceAccess.parse(authInfo.extra) : undefined),
  { maxRequestBodySize: maxAuthenticatedBody },
);
const discoveryMethods = z.object({ method: z.enum(["initialize", "notifications/initialized", "server/discover", "tools/list"]) });

function discoveryRequest(body: string) {
  try { return discoveryMethods.safeParse(JSON.parse(body)).success; }
  catch { return false; }
}

function challenge(invalid: boolean) {
  return oauthError(invalid ? "invalid_token" : "unauthorized", 401, {
    "WWW-Authenticate": `Bearer resource_metadata="${resourceMetadataUrl()}", scope="${formsScope}"${invalid ? ', error="invalid_token"' : ""}`,
  });
}

async function serve(request: Request) {
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== appUrl()) return new Response("Forbidden origin.", { status: 403, headers: noStore });
  const hostError = hostHeaderValidationResponse(request, [new URL(appUrl()).hostname]);
  if (hostError) return hostError;

  try {
    const authorization = request.headers.get("authorization");
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(authorization ?? "")?.[1];
    const access = token ? await authenticateMcp(token) : null;
    if (authorization !== null && (!token || !access)) return challenge(true);
    if (!access && request.method !== "POST") return challenge(false);

    const body = request.method === "POST" ? await readText(request, access ? maxAuthenticatedBody : 16_384) : undefined;
    const bounded = new Request(request.url, {
      method: request.method,
      headers: request.headers,
      signal: request.signal,
      body,
    });
    // Clients can inspect the tool definitions before they ask the user to connect.
    if (!access || !token) {
      return body !== undefined && discoveryRequest(body) ? handler.fetch(bounded) : challenge(false);
    }

    await rateLimit("mcp-requests", `${access.organizationId}:${access.actorId}`, 180, 60);
    const response = await handler.fetch(bounded, {
      authInfo: {
        token,
        clientId: access.clientId,
        expiresAt: access.expiresAt,
        scopes: [formsScope],
        resource: new URL(mcpResource()),
        resourceMetadataUrl: resourceMetadataUrl(),
        extra: access,
      },
    });
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, { status: response.status, headers });
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    return Response.json(
      { jsonrpc: "2.0", id: null, error: { code: -32000, message: error.message } },
      { status: error.status, headers: { ...noStore, ...(error.status === 429 && { "Retry-After": "60" }) } },
    );
  }
}

export const GET = serve;
export const POST = serve;
export const DELETE = serve;
