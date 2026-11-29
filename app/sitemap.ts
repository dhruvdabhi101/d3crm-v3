import type { MetadataRoute } from "next";
import { blogPosts } from "@/lib/site/blog";
import { publicPaths } from "@/lib/site/guides";
import { siteUrl } from "@/lib/site/seo";

// Blog posts have a publication date, so they carry lastModified. Other pages list only their URL.
export default function sitemap(): MetadataRoute.Sitemap {
  const dated = new Map(blogPosts.map(post => [`/blog/${post.slug}`, new Date(`${post.updated ?? post.published}T00:00:00Z`)]));
  return publicPaths.map(path => ({ url: new URL(path, siteUrl).href, ...(dated.has(path) ? { lastModified: dated.get(path) } : {}) }));
}
