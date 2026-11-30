import { createHash } from "node:crypto";
import { Role } from "@prisma/client";
import { z } from "zod";
import { appUrl, RequestError } from "../security.ts";

export const formsScope = "forms";
export const mcpResource = () => `${appUrl()}/mcp`;
export const resourceMetadataUrl = () => `${appUrl()}/.well-known/oauth-protected-resource/mcp`;
export const noStore = { "Cache-Control": "no-store" };

export function protectedResourceMetadata() {
  return {
    resource: mcpResource(),
    resource_name: "d3CRM",
    authorization_servers: [appUrl()],
    scopes_supported: [formsScope],
    bearer_methods_supported: ["header"],
  };
}

export function authorizationServerMetadata() {
  const issuer = appUrl();
  return {
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/oauth/token`,
    registration_endpoint: `${issuer}/oauth/register`,
    scopes_supported: [formsScope],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_basic", "client_secret_post"],
    authorization_response_iss_parameter_supported: true,
    client_id_metadata_document_supported: true,
  };
}

export function oauthError(error: string, status = 400, headers?: HeadersInit) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return Response.json({ error }, { status, headers: responseHeaders });
}

export function oauthThrottle(error: unknown) {
  if (!(error instanceof RequestError)) throw error;
  return error.status === 429
    ? oauthError("temporarily_unavailable", 429, { "Retry-After": "60" })
    : oauthError("invalid_request", error.status);
}

export function manageForms(role: Role, verified: boolean) {
  return verified && (role === Role.ADMIN || role === Role.OWNER);
}

export function pkceChallenge(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}

export const codeVerifier = z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/);
export const codeChallenge = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export function validResource(resource: string | null) {
  return resource === null || resource === mcpResource();
}

export function isLoopback(host: string) {
  return host === "127.0.0.1" || host === "[::1]" || host === "localhost";
}

export function validRedirectUri(uri: string) {
  const url = URL.parse(uri);
  return Boolean(url && uri === uri.trim() && !/[\s\\#\u0000-\u001f\u007f]/.test(uri) && !url.username && !url.password &&
    (url.protocol === "https:" || (url.protocol === "http:" && isLoopback(url.hostname))));
}

export function registeredRedirect(redirectUri: string, registered: string[]) {
  if (!validRedirectUri(redirectUri)) return false;
  if (registered.includes(redirectUri)) return true;
  const incoming = new URL(redirectUri);
  if (incoming.protocol !== "http:" || !isLoopback(incoming.hostname)) return false;
  const withoutPort = (url: URL) => {
    url.port = "";
    return url.href;
  };
  return registered.some(value => {
    const url = new URL(value);
    return withoutPort(url) === withoutPort(incoming);
  });
}

export function authorizationCallback(
  redirectUri: string,
  state: string | undefined,
  result: { code: string } | { error: string },
) {
  const url = new URL(redirectUri);
  for (const parameter of ["code", "error", "error_description", "state", "iss"]) url.searchParams.delete(parameter);
  if ("code" in result) url.searchParams.set("code", result.code);
  else url.searchParams.set("error", result.error);
  if (state !== undefined) url.searchParams.set("state", state);
  url.searchParams.set("iss", appUrl());
  return url.href;
}
