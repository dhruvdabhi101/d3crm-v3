import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts } from "@/lib/site/blog";
import { guides } from "@/lib/site/guides";
import { breadcrumb, jsonLd, publicMetadata, siteUrl } from "@/lib/site/seo";
import { Contents } from "../../_parts/contents";
import { Crumbs } from "../../_parts/crumbs";
import { SiteTable } from "../../_parts/table";

export const dynamicParams = false;
export function generateStaticParams() { return blogPosts.map(post => ({ slug: post.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find(item => item.slug === slug);
  if (!post) notFound();
  return publicMetadata(post.title, post.description, `/blog/${slug}`);
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find(item => item.slug === slug);
  if (!post) notFound();
  const path = `/blog/${slug}`;
  const related = guides.find(item => item.slug === post.related)!;
  const schema = { "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: post.description, datePublished: post.published, dateModified: post.updated, url: new URL(path, siteUrl).href, author: { "@type": "Organization", name: "d3CRM", url: siteUrl.href }, publisher: { "@id": `${siteUrl.href}#organization` }, about: { "@id": `${siteUrl.href}#software` }, inLanguage: "en" };
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }, { name: post.title, path }])) }} />
      <Crumbs trail={[{ href: "/", label: "Home" }, { href: "/blog", label: "Blog" }]} current={post.title} />
      <header className="site-title">
        <h1>{post.title}</h1>
        <p>{post.intro}</p>
        <p className="site-dates">
          <time dateTime={post.published}>Published {post.published}</time>
          {post.updated !== post.published ? <> · Updated <time dateTime={post.updated}>{post.updated}</time></> : null}
        </p>
      </header>
      <div className="site-reading">
        <div className="site-aside">
          <Contents items={post.sections.map((section, index) => ({ id: `section-${index + 1}`, title: section.title }))} />
        </div>
        <div className="site-prose">
          {post.sections.map((section, index) => (
            <section id={`section-${index + 1}`} key={section.title}>
              <h2>{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {"table" in section ? <SiteTable label={`${section.title}: comparison table`} columns={section.table.headers.map((name) => ({ name }))} rows={section.table.rows} /> : null}
              {"after" in section ? <p>{section.after}</p> : null}
            </section>
          ))}
          <aside>
            <h2>Sources</h2>
            <ul>
              {post.sources.map((source) => (
                <li key={source.href}>
                  <a href={source.href}>{source.title}</a>
                </li>
              ))}
            </ul>
          </aside>
          <aside>
            <h2>Keep going</h2>
            <p>
              <Link href={`/guides/${related.slug}`}>{related.title}</Link>
            </p>
            <p>
              <Link href="/compare">Compare form tools and CRMs</Link> or <Link href="/demo">explore the fictional demo workspace</Link>.
            </p>
          </aside>
        </div>
      </div>
    </article>
  );
}
