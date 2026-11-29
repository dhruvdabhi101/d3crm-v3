import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site/seo";

// Private workspace and API routes stay out of every crawler's reach.
const privatePaths = ["/api/", "/dashboard", "/forms", "/submissions", "/settings", "/reports", "/activity", "/clients", "/templates", "/follow-ups"];

// Named groups make the AI search policy explicit. Each group repeats the same private-route rules.
// Public pages are allowed for all of them; account pages remain crawlable so their noindex metadata can be read.
const crawlerGroups = ["*", "Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "Claude-User"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: crawlerGroups.map(userAgent => ({ userAgent, allow: "/", disallow: privatePaths })),
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
