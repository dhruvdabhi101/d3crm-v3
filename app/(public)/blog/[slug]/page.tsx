import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts } from "@/lib/site/blog";
import { guides } from "@/lib/site/guides";
import { breadcrumb, jsonLd, publicMetadata, siteUrl } from "@/lib/site/seo";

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
  const sources = (
    <aside className="resource-section">
      <h2>Sources</h2>
      <ul>
        {post.sources.map(source => (
          <li key={source.href}><a href={source.href}>{source.title}</a></li>
        ))}
      </ul>
    </aside>
  );
  return <article className="guide-article"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }, { name: post.title, path }])) }} /><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/blog">Blog</Link><span aria-hidden="true">/</span><span aria-current="page">{post.title}</span></nav><h1>{post.title}</h1><p className="resource-intro">{post.intro}</p><p className="resource-intro"><time dateTime={post.published}>Published {post.published}</time>{post.updated !== post.published ? <> · Updated <time dateTime={post.updated}>{post.updated}</time></> : null}</p><nav className="guide-contents" aria-label="On this page"><strong>On this page</strong><ol>{post.sections.map((section, index) => <li key={section.title}><a href={`#section-${index + 1}`}>{section.title}</a></li>)}</ol></nav>{post.sections.map((section, index) => <section className="resource-section" id={`section-${index + 1}`} key={section.title}><h2>{section.title}</h2>{section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}{"table" in section ? <div className="compare-table-wrap" tabIndex={0} role="region" aria-label={`${section.title}: comparison table`}><table className="compare-table"><thead><tr>{section.table.headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{section.table.rows.map(row => <tr key={row[0]}>{row.map((cell, cellIndex) => cellIndex === 0 ? <th scope="row" key={cell}>{cell}</th> : <td key={cell}>{cell}</td>)}</tr>)}</tbody></table></div> : null}{"after" in section ? <p>{section.after}</p> : null}</section>)}{sources}<aside className="resource-section"><h2>Keep going</h2><p><Link href={`/guides/${related.slug}`}>{related.title}</Link></p><p><Link href="/compare">Compare form tools and CRMs</Link> or <Link href="/demo">explore the fictional demo workspace</Link>.</p></aside></article>;
}
