import { db } from "@/lib/db";
import { registrationSchema } from "@/lib/mcp/clients";
import { noStore, oauthError, oauthThrottle } from "@/lib/mcp/oauth";
import { rateLimit } from "@/lib/rate-limit";
import { randomToken, readJson, requestIp, tokenHash } from "@/lib/security";

export async function POST(request: Request) {
  try {
    await rateLimit("mcp-register", requestIp(request.headers), 60, 60);
    const raw = await readJson(request, 16_384);
    const parsed = registrationSchema.safeParse(raw);
    if (!parsed.success) {
      return oauthError(parsed.error.issues.some(issue => issue.path[0] === "redirect_uris") ? "invalid_redirect_uri" : "invalid_client_metadata");
    }
    const input = parsed.data;
    const secret = input.token_endpoint_auth_method === "none" ? null : randomToken();
    const client = await db.mcpClient.create({
      data: {
        id: `d3mcp_${randomToken()}`,
        name: input.client_name ?? "MCP client",
        redirectUris: input.redirect_uris,
        authMethod: input.token_endpoint_auth_method,
        secretHash: secret ? tokenHash(secret) : null,
      },
    });
    return Response.json({
      client_id: client.id,
      client_name: client.name,
      redirect_uris: client.redirectUris,
      token_endpoint_auth_method: client.authMethod,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      ...(secret && { client_secret: secret, client_secret_expires_at: 0 }),
    }, { status: 201, headers: noStore });
  } catch (error) {
    return oauthThrottle(error);
  }
}
