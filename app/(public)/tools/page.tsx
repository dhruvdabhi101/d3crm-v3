import Link from "next/link";
import { publicMetadata } from "@/lib/site/seo";
import { IndexList } from "../_parts/index-list";

export const metadata = publicMetadata("Free website enquiry tools", "Build campaign links and check website contact forms before launch with free tools from d3CRM. No account required.", "/tools");

const tools = [
  { href: "/tools/campaign-url-builder", title: "Campaign URL builder", text: "Tag campaign links to identify where enquiries come from.", action: "Build a campaign link →" },
  { href: "/tools/form-launch-checklist", title: "Form launch checklist", text: "Check your form before launch, then copy or print the results.", action: "Check your launch →" },
];

export default function ToolsPage() {
  return (
    <>
      <header className="site-title">
        <h1>Free tools</h1>
        <p>No account needed. Your inputs stay in your browser.</p>
      </header>
      <IndexList entries={tools} />
      <p className="site-note">
        New to d3CRM? <Link href="/guides/connect-website-forms">Read the website form integration guide</Link>.
      </p>
    </>
  );
}
