import Link from "next/link";
import { guides } from "@/lib/site/guides";
import { publicMetadata } from "@/lib/site/seo";
import { IndexList } from "../_parts/index-list";

export const metadata = publicMetadata("Website forms and lead management guides", "Practical d3CRM guides for connecting contact forms, managing client enquiries, and following up on website leads.", "/guides");

export default function GuidesPage() {
  return (
    <>
      <header className="site-title">
        <h1>Guides</h1>
      </header>
      <IndexList entries={guides.map((guide) => ({ href: `/guides/${guide.slug}`, title: guide.title, text: guide.description, action: "Read the guide →" }))} />
      <p className="site-note">
        Looking for comparisons and articles? Read the <Link href="/blog">blog</Link>. Ready to launch? Use the <Link href="/tools/form-launch-checklist">form launch checklist</Link> and <Link href="/tools/campaign-url-builder">campaign URL builder</Link>.
      </p>
    </>
  );
}
