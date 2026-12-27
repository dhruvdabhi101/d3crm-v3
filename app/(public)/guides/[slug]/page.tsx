import Link from "next/link";
import { notFound } from "next/navigation";
import { guides } from "@/lib/site/guides";
import { breadcrumb, jsonLd, publicMetadata, siteUrl } from "@/lib/site/seo";
import { Contents } from "../../_parts/contents";
import { Crumbs } from "../../_parts/crumbs";

export const dynamicParams = false;
export function generateStaticParams() { return guides.map(guide => ({ slug: guide.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = guides.find(item => item.slug === slug);
  if (!guide) notFound();
  return publicMetadata(guide.title, guide.description, `/guides/${slug}`);
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = guides.find(item => item.slug === slug);
  if (!guide) notFound();
  const path = `/guides/${slug}`;
  const related = guides.find(item => item.slug === guide.related)!;
  const schema = { "@context": "https://schema.org", "@type": "TechArticle", headline: guide.title, description: guide.description, url: new URL(path, siteUrl).href, author: { "@type": "Organization", name: "d3CRM", url: siteUrl.href }, publisher: { "@id": `${siteUrl.href}#organization` }, about: { "@id": `${siteUrl.href}#software` }, inLanguage: "en" };
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: guide.title, path }])) }} />
      <Crumbs trail={[{ href: "/", label: "Home" }, { href: "/guides", label: "Guides" }]} current={guide.title} />
      <header className="site-title">
        <h1>{guide.title}</h1>
        <p>{guide.intro}</p>
      </header>
      <div className="site-reading">
        <div className="site-aside">
          <Contents items={guide.sections.map((section, index) => ({ id: `step-${index + 1}`, title: section.title }))} />
        </div>
        <div className="site-prose">
          {guide.sections.map((section, index) => (
            <section id={`step-${index + 1}`} key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </section>
          ))}
          <aside>
            <h2>Keep going</h2>
            <p>
              <Link href={`/guides/${related.slug}`}>{related.title}</Link>
            </p>
            <p>
              <Link href="/tools/form-launch-checklist">Check your form before launch</Link> or <Link href="/demo">explore the fictional demo workspace</Link>.
            </p>
          </aside>
        </div>
      </div>
    </article>
  );
}
