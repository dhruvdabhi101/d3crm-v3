import { blogPosts } from "@/lib/site/blog";
import { publicMetadata } from "@/lib/site/seo";
import { IndexList } from "../_parts/index-list";

export const metadata = publicMetadata("Blog: website enquiries and form backends", "Articles on handling website enquiries, choosing a form backend, and following up on leads with a shared inbox.", "/blog");

export default function BlogPage() {
  return (
    <>
      <header className="site-title">
        <h1>Blog</h1>
      </header>
      <IndexList entries={blogPosts.map((post) => ({ href: `/blog/${post.slug}`, title: post.title, text: post.description, action: "Read the article →" }))} />
    </>
  );
}
