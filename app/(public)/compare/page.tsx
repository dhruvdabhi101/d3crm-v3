import Link from "next/link";
import { blogPosts } from "@/lib/site/blog";
import { breadcrumb, jsonLd, publicMetadata, siteUrl } from "@/lib/site/seo";

const title = "d3CRM vs Formspree and other contact form backends";
const description = "Compare d3CRM with Formspree, Forminit (formerly Getform), Basin, Web3Forms, hosted form builders, and full CRMs for following up on website enquiries.";

export const metadata = publicMetadata(title, description, "/compare");

const rows = [
  ["Receive submissions from your own website", "Yes", "Yes", "Embed or link to a hosted form", "Yes, usually with their own form or tracking script"],
  ["Email alert on a new submission", "Yes", "Yes", "Yes", "Yes"],
  ["Each enquiry has an owner", "Manual, default assignee, or round robin per form", "Not the core model; submissions are a shared list", "No", "Yes"],
  ["Status pipeline for enquiries", "New, Contacted, Qualified, Won, Lost, Spam", "Read, archive, or mark spam", "No", "Yes, built around deals"],
  ["Follow-up dates and an overdue agenda", "Yes", "No; usually added through another tool", "No", "Yes"],
  ["Notes, reply templates, and same-email history", "Yes", "Limited or through integrations", "No", "Yes"],
  ["Separate client workspaces for agencies", "Yes, with a cross-client overview", "Varies by plan", "Varies by plan", "Usually separate accounts"],
  ["Test the endpoint without creating a lead", "Yes, a dedicated dry-run endpoint", "Varies", "Not applicable", "Varies"],
  ["Campaign context stored with the enquiry", "Landing page, referrer, and UTM values", "Only fields you add yourself", "Hidden fields on some plans", "Yes, often through visitor tracking cookies"],
  ["Setup effort", "Generated snippet for your existing form", "Change the form action URL", "Build the form in their editor", "Install a tracking script, configure pipelines and properties"],
];

const sections = [
  { id: "inbox-is-not-a-workflow", title: "A submission inbox is not a follow-up process", body: "Form backends such as Formspree, Forminit, Basin, Formcarry, and Web3Forms solve one problem well: a static or no-code website gets a working contact form without a server. The submission lands in an email inbox and a list in their dashboard. What happens next is left to you. On a team, that usually means forwarded emails, a shared spreadsheet, or a Zapier step into another tool. Nobody owns the enquiry by default, and nothing reminds you when a reply is overdue. d3CRM starts where those tools stop. Your team can give each enquiry an owner, add notes, and set a follow-up date. Everyone sees the same status." },
  { id: "keep-your-website", title: "Keep the website you already have", body: "Hosted form builders like Typeform, Tally, Jotform, and Google Forms ask you to build the form in their editor and embed or link to it. That is fine for surveys, but contact forms are usually part of the site design already. d3CRM connects to your existing form. The connection wizard generates either a complete HTML and JavaScript form or a submit handler for a form element you already have. The handler validates inputs, prevents double submits, keeps the visitor's answers when a request fails, and can attach the landing page, referrer, and UTM values." },
  { id: "lighter-than-a-crm", title: "Lighter than a full CRM", body: "HubSpot, Pipedrive, and Zoho can also capture website leads, but they are built around contacts, companies, deals, and revenue forecasts. For a small team or an agency whose leads arrive through a contact form, that can mean configuring pipelines, properties, and tracking scripts before the first reply. d3CRM keeps a smaller model: a form, its enquiries, and the next action on each one. The pipeline tracks enquiries rather than deal values, and campaign reports describe what visitors submitted rather than tracking them with cookies." },
  { id: "built-for-agencies", title: "Built for agencies that look after client websites", body: "If you build or maintain websites for clients, each client can have a separate workspace with its own forms, enquiries, members, and settings. Your cross-client overview shows only workspaces you can access. Invite the client as a member or viewer, route their enquiries to the right person, and transfer ownership when you hand the site over. With a form backend, the same setup often means a shared account, one email forwarding rule per client, or a separate subscription per site." },
  { id: "safe-to-launch", title: "Safer to launch and hand over", body: "Publishable form keys are hashed and can be rotated, and each form can restrict which website origins may submit. Submissions are validated against the form schema, with payload limits, a honeypot field, and per-IP throttling. A dry-run verify endpoint checks the real key, origin, and fields from the live website without creating an enquiry, sending email, or firing webhooks. Form edits keep schema snapshots, so older responses and CSV exports stay readable. Webhooks are signed and retried, and their delivery history is visible." },
  { id: "when-not-to-switch", title: "When another tool is the better choice", body: "Choose a plain form backend when one person reads every message and email is enough. Some backends support larger attachments, automatic confirmations, and more direct integrations. With private storage configured, d3CRM accepts up to three PDF, JPG, or PNG files with a combined limit of 4 MB per enquiry. Choose a hosted builder for multi-page surveys, quizzes, and conditional logic. Choose a full CRM when you need sales sequences, email tracking, or revenue forecasting. d3CRM does not send replies for you: drafts open in your own email app so you review and send them. Your website also needs to support custom JavaScript for the generated snippet." },
];

export default function ComparePage() {
  const schema = { "@context": "https://schema.org", "@type": "Article", headline: title, description, url: new URL("/compare", siteUrl).href, author: { "@type": "Organization", name: "d3CRM", url: siteUrl.href }, publisher: { "@id": `${siteUrl.href}#organization` }, about: { "@id": `${siteUrl.href}#software` }, inLanguage: "en" };
  const articles = (
    <section className="resource-section" id="product-comparisons">
      <h2>Compare individual products</h2>
      <ul>
        {blogPosts.map(post => (
          <li key={post.slug}><Link href={`/blog/${post.slug}`}>{post.title}</Link></li>
        ))}
      </ul>
    </section>
  );
  return <article><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb([{ name: "Home", path: "/" }, { name: "Compare", path: "/compare" }])) }} /><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Compare</span></nav><h1>Compare d3CRM and form tools</h1><p className="resource-intro">Compare form collection, enquiry follow-up, and full CRM tools.</p><nav className="guide-contents" aria-label="On this page"><strong>On this page</strong><ol><li><a href="#at-a-glance">At a glance</a></li>{sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}<li><a href="#product-comparisons">Compare individual products</a></li></ol></nav><section className="resource-section compare-section" id="at-a-glance"><h2>At a glance</h2><div className="compare-table-wrap" tabIndex={0} role="region" aria-label="Comparison table"><table className="compare-table"><thead><tr><th scope="col">Capability</th><th scope="col">d3CRM</th><th scope="col">Form backends<br /><small>Formspree, Forminit (formerly Getform), Basin, Web3Forms</small></th><th scope="col">Hosted builders<br /><small>Typeform, Tally, Google Forms</small></th><th scope="col">Full CRMs<br /><small>HubSpot, Pipedrive</small></th></tr></thead><tbody>{rows.map(([capability, ...cells]) => <tr key={capability}><th scope="row">{capability}</th>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody></table></div><p className="compare-note">Competitor features and plans change. Check each vendor&apos;s current documentation for plan limits and integrations.</p></section>{sections.map(section => <section className="resource-section" id={section.id} key={section.id}><h2>{section.title}</h2><p>{section.body}</p></section>)}{articles}<aside className="resource-section"><h2>Try it with your own form</h2><p><Link href="/demo">Explore the fictional demo workspace</Link> without an account, or read <Link href="/guides/connect-website-forms">how to connect an existing website form</Link>. Moving from a form backend usually means swapping the form&apos;s submit handler for the generated d3CRM snippet.</p></aside></article>;
}
