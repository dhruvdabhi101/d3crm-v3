import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { FormStatus, PrismaClient, Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";

const local = new URL(process.env.NEXTAUTH_URL ?? "http://missing");
const database = new URL(process.env.DATABASE_URL ?? "http://missing");
if (!["127.0.0.1", "localhost"].includes(local.hostname) ||
    !["127.0.0.1", "localhost"].includes(database.hostname) || !database.pathname.endsWith("_test")) {
  throw new Error("MCP UI checks require an isolated local test database and server.");
}

const db = new PrismaClient();
const origin = local.origin;
const resource = `${origin}/mcp`;
const callback = "https://mcp-client.example.test/oauth/callback";
const suffix = randomUUID();
const email = `mcp-${suffix}@example.test`;
const password = "UI-Test-Password2026!";
const formFields = [{ id: "email", label: "Email", type: "email", required: true }];
const secretOrg = `MCP other workspace ${suffix}`;
const activeOrg = `MCP test workspace ${suffix}`;
const registeredClients: string[] = [];
let userId: string;
let orgId: string;
let otherOrgId: string;
let foreignFormId: string;

const oauthTokens = z.object({ access_token: z.string(), refresh_token: z.string(), scope: z.literal("forms") });

test.beforeAll(async () => {
  const user = await db.user.create({ data: { email, name: "MCP test user", passwordHash: await hash(password, 8), emailVerifiedAt: new Date() } });
  userId = user.id;
  const organization = await db.organization.create({
    data: { plan: "PRO", name: activeOrg, slug: `mcp-main-${suffix}`, members: { create: { userId, role: Role.ADMIN } } },
  });
  orgId = organization.id;
  const foreign = await db.organization.create({
    data: { name: secretOrg, slug: `mcp-other-${suffix}`, members: { create: { userId, role: Role.VIEWER } } },
  });
  otherOrgId = foreign.id;
  const form = await db.form.create({
    data: { organizationId: otherOrgId, slug: `mcp-foreign-${suffix}`, name: "Private form", schema: { version: 1, fields: formFields }, keyHash: randomUUID(), keyPrefix: "test" },
  });
  foreignFormId = form.id;
});

test.afterAll(async () => {
  await db.mcpClient.deleteMany({ where: { id: { in: registeredClients } } });
  await db.organization.deleteMany({ where: { id: { in: [orgId, otherOrgId].filter(Boolean) } } });
  if (userId) await db.user.delete({ where: { id: userId } });
  await db.$disconnect();
});

async function startAuthorization(request: APIRequestContext, name: string, authMethod = "none") {
  const registration = await request.post("/oauth/register", {
    data: { client_name: name, token_endpoint_auth_method: authMethod, redirect_uris: [callback] },
  });
  expect(registration.status()).toBe(201);
  const { client_id, client_secret } = z.object({ client_id: z.string(), client_secret: z.string().optional() }).parse(await registration.json());
  registeredClients.push(client_id);
  const verifier = randomBytes(32).toString("base64url");
  const state = randomUUID();
  const query = new URLSearchParams({
    client_id,
    redirect_uri: callback,
    response_type: "code",
    scope: "forms",
    resource,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    state,
  });
  return { query, verifier, state, clientId: client_id, clientSecret: client_secret };
}

async function signIn(page: Page) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function interceptCallback(page: Page) {
  await page.route(`${callback}**`, route => route.fulfill({ status: 200, contentType: "text/plain", body: "Authorization returned" }));
}

function rpc(request: APIRequestContext, method: string, params: unknown, headers?: Record<string, string>) {
  return request.post("/mcp", {
    headers: { Accept: "application/json, text/event-stream", ...headers },
    data: { jsonrpc: "2.0", id: 1, method, params },
  });
}

async function connect(access: string, legacy = false) {
  const client = new Client({ name: "d3CRM integration test", version: "1.0.0" }, {
    versionNegotiation: { mode: legacy ? "legacy" : { pin: "2026-07-28" } },
  });
  await client.connect(new StreamableHTTPClientTransport(new URL(resource), { requestInit: { headers: { Authorization: `Bearer ${access}` } } }));
  return client;
}

test("OAuth discovery advertises the resource and hides workspace data until sign-in", async ({ request }) => {
  const discovery = await request.get("/.well-known/oauth-protected-resource/mcp");
  expect(await discovery.json()).toMatchObject({ resource, authorization_servers: [origin] });
  const issuer = await request.get("/.well-known/oauth-authorization-server");
  expect(await issuer.json()).toMatchObject({ issuer: origin, client_id_metadata_document_supported: true, code_challenge_methods_supported: ["S256"] });
  const listing = await rpc(request, "tools/list", {});
  expect(listing.status()).toBe(200);
  expect(await listing.text()).toContain("create_form");
  const call = await rpc(request, "tools/call", { name: "list_forms", arguments: {} });
  expect(call.status()).toBe(401);
  expect(call.headers()["www-authenticate"]).toContain(`${origin}/.well-known/oauth-protected-resource/mcp`);
  expect((await rpc(request, "tools/list", {}, { Origin: "https://unrelated.example" })).status()).toBe(403);
});

test("a signed-in administrator can connect, manage forms, refresh, and disconnect", async ({ page, request }) => {
  const clientAuth = await startAuthorization(request, "Test assistant");
  await interceptCallback(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`/oauth/authorize?${clientAuth.query}`);
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=/);
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Connect an AI app" })).toBeVisible();
  await expect(page.getByText(activeOrg, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel("Form access").selectOption("manage");
  await page.getByRole("button", { name: "Allow access" }).click();
  await expect(page).toHaveURL(url => url.href.startsWith(`${callback}?`));
  await expect(page.getByText("Authorization returned")).toBeVisible();
  const returned = new URL(page.url()).searchParams;
  expect(returned.get("state")).toBe(clientAuth.state);
  expect(returned.get("iss")).toBe(origin);
  const grant = {
    grant_type: "authorization_code",
    client_id: clientAuth.clientId,
    redirect_uri: callback,
    code: returned.get("code") ?? "",
    code_verifier: clientAuth.verifier,
    resource,
  };

  expect((await request.post("/oauth/token", { form: { ...grant, resource: `${origin}/other` } })).status()).toBe(400);
  expect((await request.post("/oauth/token", { form: { ...grant, code_verifier: randomBytes(32).toString("base64url") } })).status()).toBe(400);
  const issued = await request.post("/oauth/token", { form: grant });
  expect(issued.ok()).toBe(true);
  const tokens = oauthTokens.parse(await issued.json());
  expect((await request.post("/oauth/token", { form: grant })).status()).toBe(400);

  const client = await connect(tokens.access_token);
  try {
    const { tools } = await client.listTools();
    expect(tools.map(tool => tool.name)).toEqual(expect.arrayContaining(["list_forms", "get_form", "create_form", "update_form", "duplicate_form", "set_form_status"]));
    const create = { name: "MCP enquiries", fields: formFields, allowedOrigins: ["https://example.com"] };
    const invalid = await client.callTool({ name: "create_form", arguments: { ...create, fields: [...formFields, ...formFields] } });
    expect(invalid.isError).toBe(true);
    const created = await client.callTool({ name: "create_form", arguments: create });
    expect(created.isError).not.toBe(true);
    const form = z.object({ id: z.string(), key: z.string().startsWith("d3f_"), status: z.literal("DRAFT"), schemaVersion: z.number() }).parse(created.structuredContent);
    const get = await client.callTool({ name: "get_form", arguments: { formId: form.id } });
    expect(get.structuredContent).toMatchObject({ id: form.id, name: create.name, allowedOrigins: create.allowedOrigins, schema: { fields: formFields } });
    expect(get.structuredContent).not.toHaveProperty("key");
    expect(get.structuredContent).not.toHaveProperty("keyHash");
    const foreign = await client.callTool({ name: "get_form", arguments: { formId: foreignFormId } });
    expect(foreign.isError).toBe(true);
    const edit = { ...create, name: "Updated enquiries", formId: form.id, schemaVersion: form.schemaVersion };
    expect((await client.callTool({ name: "update_form", arguments: edit })).isError).not.toBe(true);
    expect((await client.callTool({ name: "update_form", arguments: edit })).isError).toBe(true);
    expect((await client.callTool({ name: "duplicate_form", arguments: { formId: form.id, name: "Copied enquiries" } })).structuredContent).toMatchObject({ status: "DRAFT" });
    expect((await client.callTool({ name: "set_form_status", arguments: { formId: form.id, status: "LIVE" } })).isError).not.toBe(true);
    expect(await db.form.findUnique({ where: { id: form.id }, select: { status: true } })).toEqual({ status: FormStatus.LIVE });
    const listed = await client.callTool({ name: "list_forms", arguments: { limit: 1 } });
    expect(listed.structuredContent).toMatchObject({ nextCursor: expect.any(String) });
    expect(JSON.stringify(listed.structuredContent)).not.toContain(foreignFormId);

    await db.organizationMember.update({ where: { userId_organizationId: { userId, organizationId: orgId } }, data: { role: Role.VIEWER } });
    const demoted = await connect(tokens.access_token, true);
    try {
      expect((await demoted.listTools()).tools.map(tool => tool.name)).not.toContain("create_form");
    } finally {
      await demoted.close();
      await db.organizationMember.update({ where: { userId_organizationId: { userId, organizationId: orgId } }, data: { role: Role.ADMIN } });
    }
  } finally {
    await client.close();
  }

  const refreshRequest = { grant_type: "refresh_token", client_id: clientAuth.clientId, refresh_token: tokens.refresh_token, resource };
  const refreshed = await request.post("/oauth/token", { form: refreshRequest });
  expect(refreshed.ok()).toBe(true);
  const newTokens = oauthTokens.parse(await refreshed.json());
  const old = await rpc(request, "tools/list", {}, { Authorization: `Bearer ${tokens.access_token}` });
  expect(old.status()).toBe(401);

  const settings = await page.context().newPage();
  await settings.setViewportSize({ width: 320, height: 720 });
  await settings.goto("/settings");
  await settings.getByRole("link", { name: "Manage AI connections" }).click();
  await expect(settings.getByText("Can view and manage forms")).toBeVisible();
  expect(await settings.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await settings.getByRole("button", { name: "Disconnect Test assistant" }).click();
  await expect(settings.getByText("You have no connected AI apps in this workspace.")).toBeVisible();
  expect((await rpc(request, "tools/list", {}, { Authorization: `Bearer ${newTokens.access_token}` })).status()).toBe(401);
  expect((await request.post("/oauth/token", { form: { ...refreshRequest, refresh_token: newTokens.refresh_token } })).status()).toBe(400);
});

test("a viewer can connect with read access and refresh-token reuse revokes the grant", async ({ page, context, request }) => {
  const clientAuth = await startAuthorization(request, "Read assistant", "client_secret_basic");
  expect(clientAuth.clientSecret).toBeTruthy();
  const authorization = { Authorization: `Basic ${Buffer.from(`${clientAuth.clientId}:${clientAuth.clientSecret}`).toString("base64")}` };
  await context.addCookies([{ name: "d3crm-organization", value: otherOrgId, url: origin }]);
  await interceptCallback(page);
  await page.goto(`/oauth/authorize?${clientAuth.query}`);
  await signIn(page);
  await expect(page.getByText(secretOrg, { exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "View and manage forms" })).toHaveCount(0);
  await page.getByRole("button", { name: "Allow access" }).click();
  await expect(page).toHaveURL(url => url.href.startsWith(`${callback}?`));
  await expect(page.getByText("Authorization returned")).toBeVisible();
  const grantRequest = {
    grant_type: "authorization_code", client_id: clientAuth.clientId, redirect_uri: callback,
    code: new URL(page.url()).searchParams.get("code") ?? "", code_verifier: clientAuth.verifier, resource,
  };
  expect((await request.post("/oauth/token", { form: grantRequest })).status()).toBe(401);
  const issued = await request.post("/oauth/token", { form: grantRequest, headers: authorization });
  const tokens = oauthTokens.parse(await issued.json());
  const legacy = await connect(tokens.access_token, true);
  try {
    expect((await legacy.listTools()).tools.map(tool => tool.name)).toEqual(["get_workspace", "list_forms", "get_form"]);
    const listed = await legacy.callTool({ name: "list_forms", arguments: {} });
    expect(JSON.stringify(listed.structuredContent)).toContain(foreignFormId);
  } finally {
    await legacy.close();
  }
  const grant = { grant_type: "refresh_token", client_id: clientAuth.clientId, refresh_token: tokens.refresh_token, resource };
  const refreshed = await request.post("/oauth/token", { form: grant, headers: authorization });
  const latest = oauthTokens.parse(await refreshed.json());
  expect((await request.post("/oauth/token", { form: grant, headers: authorization })).status()).toBe(400);
  expect((await rpc(request, "tools/list", {}, { Authorization: `Bearer ${latest.access_token}` })).status()).toBe(401);
});
