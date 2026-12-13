import Link from "next/link";
import { blogPosts } from "@/lib/site/blog";
import { publicMetadata } from "@/lib/site/seo";

export const metadata = publicMetadata("Blog: website enquiries and form backends", "Articles on handling website enquiries, choosing a form backend, and following up on leads with a shared inbox.", "/blog");

export default function BlogPage() {
  return <><h1>Blog</h1><div className="resource-grid">{blogPosts.map(post => <article className="resource-card" key={post.slug}><h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2><p>{post.description}</p><Link className="text-link" href={`/blog/${post.slug}`}>Read the article →</Link></article>)}</div></>;
}
