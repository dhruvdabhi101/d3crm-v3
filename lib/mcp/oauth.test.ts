import assert from "node:assert/strict";
import test from "node:test";
import { Role } from "@prisma/client";
import { appUrl } from "../security.ts";
import { authorizationCallback, codeVerifier, manageForms, mcpResource, pkceChallenge, registeredRedirect, validResource } from "./oauth.ts";

test("OAuth verifies registered redirects exactly apart from an HTTP loopback port", () => {
  const web = ["https://example.com/callback"];
  assert.equal(registeredRedirect(web[0], web), true);
  for (const value of ["https://example.com.evil/callback", "https://example.com/callback?next=elsewhere", "https://example.com/callback#fragment", "http://example.com/callback", "javascript:alert(1)"]) {
    assert.equal(registeredRedirect(value, web), false);
  }
  const loopback = ["http://127.0.0.1:9090/callback"];
  assert.equal(registeredRedirect("http://127.0.0.1:32479/callback", loopback), true);
  assert.equal(registeredRedirect("http://127.0.0.1:32479/other", loopback), false);
  assert.equal(registeredRedirect("http://localhost:32479/callback", loopback), false);
});

test("OAuth preserves state, sets the issuer, and binds tokens to the MCP resource", () => {
  const callback = new URL(authorizationCallback("https://example.com/return?keep=1&code=previous", "a+b &c", { error: "access_denied" }));
  assert.equal(callback.searchParams.get("keep"), "1");
  assert.equal(callback.searchParams.get("code"), null);
  assert.equal(callback.searchParams.get("error"), "access_denied");
  assert.equal(callback.searchParams.get("state"), "a+b &c");
  assert.equal(callback.searchParams.get("iss"), appUrl());
  assert.equal(validResource(mcpResource()), true);
  assert.equal(validResource(`${mcpResource()}/`), false);
  assert.equal(validResource("https://example.com/mcp"), false);
});

test("OAuth requires S256 PKCE and d3CRM verifies admin email for form changes", () => {
  const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
  assert.equal(codeVerifier.safeParse(verifier).success, true);
  assert.equal(pkceChallenge(verifier), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  assert.equal(codeVerifier.safeParse("short").success, false);
  assert.equal(manageForms(Role.ADMIN, true), true);
  assert.equal(manageForms(Role.OWNER, false), false);
  assert.equal(manageForms(Role.VIEWER, true), false);
});
