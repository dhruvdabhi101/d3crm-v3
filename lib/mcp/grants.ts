import { z } from "zod";
import { db } from "../db.ts";
import { decrypt, encrypt, randomToken, safeEqual, tokenHash } from "../security.ts";
import { codeChallenge, formsScope, manageForms, mcpResource, pkceChallenge, validRedirectUri } from "./oauth.ts";

const consentSchema = z.object({
  membershipId: z.string(),
  sessionVersion: z.number(),
  expiresAt: z.number(),
  resource: z.string(),
  clientId: z.string(),
  clientName: z.string(),
  redirectUri: z.string().refine(validRedirectUri),
  challenge: codeChallenge,
  state: z.string().optional(),
});
type Consent = z.infer<typeof consentSchema>;

export function sealConsent(consent: Omit<Consent, "expiresAt" | "resource">) {
  return encrypt(JSON.stringify({ ...consent, resource: mcpResource(), expiresAt: Date.now() + 10 * 60_000 }));
}

export function unsealConsent(value: string) {
  if (value.length > 20_000) return null;
  try {
    const result = consentSchema.safeParse(JSON.parse(decrypt(value)));
    if (result.success && result.data.expiresAt > Date.now() && result.data.resource === mcpResource()) return result.data;
  } catch {
    return null;
  }
  return null;
}

export async function issueCode(consent: Consent, canManage: boolean) {
  const code = randomToken();
  await db.$transaction(async tx => {
    if (consent.clientId.startsWith("https://")) {
      await tx.mcpClient.upsert({
        where: { id: consent.clientId },
        create: { id: consent.clientId, name: consent.clientName, redirectUris: [], authMethod: "none" },
        update: { name: consent.clientName },
      });
    }
    await tx.mcpConnection.create({
      data: {
        membershipId: consent.membershipId,
        clientId: consent.clientId,
        sessionVersion: consent.sessionVersion,
        resource: consent.resource,
        redirectUri: consent.redirectUri,
        challenge: consent.challenge,
        canManage,
        codeHash: tokenHash(code),
        expiresAt: new Date(Date.now() + 5 * 60_000),
      },
    });
  });
  return code;
}

type Exchange = { kind: "code"; code: string; verifier: string; redirectUri: string } | { kind: "refresh"; token: string };
const accessLifetime = 3600;
const refreshLifetime = 30 * 24 * 3600;

const refreshClaims = z.object({ kind: z.literal("mcp_refresh"), connectionId: z.string(), nonce: z.string() });

function refreshConnectionId(token: string) {
  if (token.length > 512) return null;
  try {
    const claims = refreshClaims.safeParse(JSON.parse(decrypt(token)));
    return claims.success ? claims.data.connectionId : null;
  } catch {
    return null;
  }
}

export async function exchangeToken(clientId: string, exchange: Exchange) {
  const now = new Date();
  const base = { clientId, resource: mcpResource(), expiresAt: { gt: now } };
  const connectionId = exchange.kind === "refresh" ? refreshConnectionId(exchange.token) : null;
  const selector = exchange.kind === "code" ? { codeHash: tokenHash(exchange.code) } : connectionId ? { id: connectionId } : null;
  if (!selector) return null;
  const connection = await db.mcpConnection.findFirst({
    where: { ...base, ...selector },
    select: {
      id: true, challenge: true, redirectUri: true, sessionVersion: true,
      membership: { select: { user: { select: { sessionVersion: true } } } },
    },
  });
  if (!connection || connection.membership.user.sessionVersion !== connection.sessionVersion) return null;
  if (exchange.kind === "code" && (exchange.redirectUri !== connection.redirectUri || !safeEqual(pkceChallenge(exchange.verifier), connection.challenge))) return null;

  const bound = { ...base, id: connection.id, membership: { user: { sessionVersion: connection.sessionVersion } } };
  const access = randomToken();
  const refresh = encrypt(JSON.stringify({ kind: "mcp_refresh", connectionId: connection.id, nonce: randomToken() }));
  const credential = exchange.kind === "code" ? { codeHash: tokenHash(exchange.code) } : { refreshHash: tokenHash(exchange.token) };
  const changed = await db.mcpConnection.updateMany({
    where: { ...bound, ...credential },
    data: {
      codeHash: null,
      accessHash: tokenHash(access),
      accessUntil: new Date(now.getTime() + accessLifetime * 1000),
      refreshHash: tokenHash(refresh),
      expiresAt: new Date(now.getTime() + refreshLifetime * 1000),
    },
  });
  if (!changed.count) {
    if (exchange.kind === "refresh") {
      // An authentic refresh token for this grant can only be stale if it was already rotated.
      await db.mcpConnection.deleteMany({ where: { ...bound, refreshHash: { not: tokenHash(exchange.token) } } });
    }
    return null;
  }
  return { access_token: access, token_type: "Bearer", expires_in: accessLifetime, refresh_token: refresh, scope: formsScope };
}

export async function authenticateMcp(token: string) {
  const now = new Date();
  const connection = await db.mcpConnection.findFirst({
    where: { accessHash: tokenHash(token), resource: mcpResource(), accessUntil: { gt: now }, expiresAt: { gt: now } },
    select: {
      clientId: true,
      canManage: true,
      sessionVersion: true,
      accessUntil: true,
      membership: {
        select: {
          organizationId: true,
          role: true,
          organization: { select: { name: true } },
          user: { select: { id: true, emailVerifiedAt: true, sessionVersion: true } },
        },
      },
    },
  });
  if (!connection?.accessUntil || connection.sessionVersion !== connection.membership.user.sessionVersion) return null;
  const { membership } = connection;
  return {
    clientId: connection.clientId,
    expiresAt: Math.floor(connection.accessUntil.getTime() / 1000),
    organizationId: membership.organizationId,
    workspaceName: membership.organization.name,
    actorId: membership.user.id,
    canManage: connection.canManage && manageForms(membership.role, Boolean(membership.user.emailVerifiedAt)),
  };
}
