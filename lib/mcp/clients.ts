import { Resolver } from "node:dns/promises";
import { request } from "node:https";
import { z } from "zod";
import { db } from "../db.ts";
import { publicIPv4, webhookUrl } from "../security.ts";
import { validRedirectUri } from "./oauth.ts";

const resolver = new Resolver({ timeout: 2000, tries: 1 });

export const tokenAuthMethod = z.enum(["none", "client_secret_basic", "client_secret_post"]);
const metadataFields = {
  client_name: z.string().trim().min(1).max(120).optional(),
  redirect_uris: z.array(z.string().max(2048).refine(validRedirectUri)).min(1).max(20),
};
export const registrationSchema = z.object({
  ...metadataFields,
  token_endpoint_auth_method: tokenAuthMethod.default("client_secret_basic"),
  grant_types: z.array(z.enum(["authorization_code", "refresh_token"])).max(2).optional(),
  response_types: z.array(z.literal("code")).max(1).optional(),
});

const clientDocument = z.object({
  ...metadataFields,
  client_id: z.string(),
  token_endpoint_auth_method: z.string().optional(),
  token_endpoint_auth_methods_supported: z.array(z.string()).optional(),
});

async function readClientDocument(clientId: string) {
  const url = new URL(webhookUrl(clientId));
  if (url.pathname === "/" || clientId.includes("#")) return null;
  const addresses = await resolver.resolve4(url.hostname);
  const address = addresses[0];
  if (!address || addresses.some(ip => !publicIPv4(ip))) return null;

  // Pin the checked address throughout TLS and never follow redirects.
  const document = await new Promise<unknown>((resolve, reject) => {
    const req = request(url, {
      agent: false,
      family: 4,
      lookup: (_hostname, _options, callback) => callback(null, address, 4),
      headers: { Accept: "application/json" },
    }, response => {
      if (response.statusCode !== 200 || !/^application\/json(?:;|$)/i.test(response.headers["content-type"] ?? "")) {
        response.destroy();
        reject(new Error("Invalid OAuth client document response."));
        return;
      }
      let length = 0;
      const chunks: Buffer[] = [];
      response.on("error", reject);
      response.on("data", (chunk: Buffer) => {
        length += chunk.length;
        if (length > 32_768) req.destroy(new Error("OAuth client document is too large."));
        else chunks.push(chunk);
      });
      response.on("end", () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
        catch (error) { reject(error); }
      });
    });
    const timer = setTimeout(() => req.destroy(new Error("OAuth client document timed out.")), 4000);
    req.on("close", () => clearTimeout(timer));
    req.on("error", reject);
    req.end();
  });
  const result = clientDocument.safeParse(document);
  if (!result.success || result.data.client_id !== clientId) return null;
  const methods = result.data.token_endpoint_auth_methods_supported ?? [result.data.token_endpoint_auth_method ?? "none"];
  if (!methods.includes("none")) return null;
  return { id: clientId, name: result.data.client_name ?? url.hostname, redirectUris: result.data.redirect_uris, authMethod: "none" };
}

export async function authorizationClient(clientId: string) {
  if (!clientId.startsWith("https://")) return db.mcpClient.findUnique({ where: { id: clientId } });
  try { return await readClientDocument(clientId); }
  catch { return null; }
}
