import { db } from "@/lib/db";
import { exchangeToken } from "@/lib/mcp/grants";
import { codeVerifier, formsScope, noStore, oauthError, oauthThrottle, validResource } from "@/lib/mcp/oauth";
import { rateLimit } from "@/lib/rate-limit";
import { readText, requestIp, safeEqual, tokenHash } from "@/lib/security";

const invalidClient = () => oauthError("invalid_client", 401, { "WWW-Authenticate": 'Basic realm="d3CRM OAuth"' });

function credentials(form: URLSearchParams, auth: string | null) {
  if (auth === null) {
    return { id: form.get("client_id"), secret: form.get("client_secret"), method: form.has("client_secret") ? "client_secret_post" : "none" };
  }
  const basic = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(auth);
  if (!basic || form.has("client_secret")) return null;
  const decoded = Buffer.from(basic[1], "base64").toString("utf8");
  const separator = decoded.indexOf(":");
  if (separator < 1) return null;
  const decode = (value: string) => decodeURIComponent(value.replaceAll("+", " "));
  try {
    const id = decode(decoded.slice(0, separator));
    if (form.has("client_id") && form.get("client_id") !== id) return null;
    return { id, secret: decode(decoded.slice(separator + 1)), method: "client_secret_basic" };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    await rateLimit("mcp-token", requestIp(request.headers), 180, 60);
    const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (type !== "application/x-www-form-urlencoded") return oauthError("invalid_request");
    const form = new URLSearchParams(await readText(request, 16_384));
    if (new Set(form.keys()).size !== form.size) return oauthError("invalid_request");
    if (!validResource(form.get("resource"))) return oauthError("invalid_target");
    if (form.has("scope") && form.get("scope") !== formsScope) return oauthError("invalid_scope");

    const submitted = credentials(form, request.headers.get("authorization"));
    if (!submitted?.id || submitted.id.length > 2048) return invalidClient();
    const client = await db.mcpClient.findUnique({ where: { id: submitted.id } });
    if (!client || submitted.method !== client.authMethod) return invalidClient();
    if (client.secretHash && (!submitted.secret || !safeEqual(tokenHash(submitted.secret), client.secretHash))) return invalidClient();

    const grant = form.get("grant_type");
    if (grant === "authorization_code") {
      const code = form.get("code");
      const verifier = form.get("code_verifier");
      const redirectUri = form.get("redirect_uri");
      if (!code || !codeVerifier.safeParse(verifier).success || !verifier || !redirectUri) return oauthError("invalid_request");
      const token = await exchangeToken(client.id, { kind: "code", code, verifier, redirectUri });
      return token ? Response.json(token, { headers: noStore }) : oauthError("invalid_grant");
    }
    if (grant === "refresh_token") {
      const refresh = form.get("refresh_token");
      if (!refresh) return oauthError("invalid_request");
      const token = await exchangeToken(client.id, { kind: "refresh", token: refresh });
      return token ? Response.json(token, { headers: noStore }) : oauthError("invalid_grant");
    }
    return oauthError("unsupported_grant_type");
  } catch (error) {
    return oauthThrottle(error);
  }
}
