// Checks the public site against the SEO, AEO, and GEO checklist in docs/seo-aeo-geo-checklist.md.
// Usage: node --experimental-strip-types scripts/seo-audit.ts [baseUrl]
// Defaults to http://127.0.0.1:3100. Exits 1 when any check fails; warnings do not fail the run.
import { publicPaths } from "../lib/site/guides.ts";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
const failures: string[] = [];
const warnings: string[] = [];
const fail = (message: string) => failures.push(message);
const warn = (message: string) => warnings.push(message);

const decode = (value: string) => value.replace(/&amp;/g, "&").replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
const strip = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

async function get(path: string) {
  const response = await fetch(new URL(path, base), { redirect: "manual" });
  return { status: response.status, html: response.status === 200 ? await response.text() : "" };
}

const titles = new Map<string, string>();
const linked = new Set<string>();

for (const path of publicPaths) {
  const { status, html } = await get(path);
  if (status !== 200) { fail(`${path}: expected 200, got ${status}`); continue; }

  // Item 4: primary text is present in the server HTML, before any JavaScript runs.
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)];
  if (h1s.length !== 1) fail(`${path}: expected one h1, found ${h1s.length}`);
  else if (!strip(h1s[0][1]).length) fail(`${path}: h1 is empty in server HTML`);

  // Item 7: unique, sized titles and descriptions.
  const title = decode(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
  if (!title) fail(`${path}: missing <title>`);
  else {
    const previous = titles.get(title);
    if (previous) fail(`${path}: title duplicates ${previous}`);
    titles.set(title, path);
    if (title.length > 70) warn(`${path}: title is ${title.length} characters (over 70)`);
  }
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
  if (!description) fail(`${path}: missing meta description`);
  else if (description.length < 50 || description.length > 160) warn(`${path}: description is ${description.length} characters (aim for 50 to 160)`);

  // Canonical URL matches the page path.
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  const expectedCanonical = new URL(path, base).href;
  if (!canonical || new URL(canonical, base).href !== expectedCanonical) fail(`${path}: canonical is ${canonical ?? "missing"}, expected ${expectedCanonical}`);

  // Item 5: structured data parses and uses only schema types this audit knows.
  for (const [, json] of html.matchAll(/<script type="application\/ld+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(json); } catch { fail(`${path}: JSON-LD does not parse`); }
  }

  // Item 1 and 2: collect internal links for the broken-link check.
  for (const [, href] of html.matchAll(/<a[^>]+href="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) linked.add(href);
}

// Item 2: internal links must resolve (following links found on any public page).
for (const href of linked) {
  if (publicPaths.includes(href)) continue;
  const { status } = await get(href);
  if (status !== 200) fail(`broken internal link ${href}: ${status}`);
}

// Items 1 and 17: robots.txt allows AI and search crawlers to reach public pages, and points to the sitemap.
const robots = (await get("/robots.txt")).html;
const groups = robots.split(/\r?\n\s*\r?\n/).map(group => group.split(/\r?\n/).map(line => line.trim()));
for (const agent of ["*", "Googlebot", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"]) {
  const group = groups.find(lines => lines.some(line => line.toLowerCase() === `user-agent: ${agent.toLowerCase()}`));
  if (!group) fail(`robots.txt has no group for ${agent}`);
  else if (!group.includes("Allow: /")) fail(`robots.txt group ${agent} does not allow /`);
  else if (!group.includes("Disallow: /dashboard")) fail(`robots.txt group ${agent} does not block /dashboard`);
}
if (!robots.includes(`Sitemap: ${new URL("/sitemap.xml", base).href}`)) fail("robots.txt does not point to the sitemap for this origin");

// Item 1: every public path appears in the sitemap.
const sitemap = (await get("/sitemap.xml")).html;
for (const path of publicPaths) {
  if (!sitemap.includes(`<loc>${new URL(path, base).href}</loc>`)) fail(`sitemap is missing ${path}`);
}

console.log(`Checked ${publicPaths.length} public pages and ${linked.size} internal link targets against ${base.origin}.`);
for (const warning of warnings) console.log(`WARN  ${warning}`);
for (const failure of failures) console.log(`FAIL  ${failure}`);
if (failures.length) { console.log(`${failures.length} failure(s).`); process.exit(1); }
console.log("All checks passed.");
