import { ArrowRight, Bot, CodeXml, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { EnquiryDeskPreview } from "@/components/enquiry-desk-preview";
import { LeadStatus } from "@/components/lead-status";
import { Prop, Props } from "@/components/page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { jsonLd, siteDescription, siteUrl } from "@/lib/site/seo";
import "./landing.css";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const SOFTWARE = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "@id": `${siteUrl.href}#software`,
  name: "d3CRM",
  url: siteUrl.href,
  description: siteDescription,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web browser",
  featureList: ["Website contact forms", "Shared enquiry inbox", "Enquiry pipeline", "Follow-up agenda", "Client workspaces", "Campaign reports", "CSV export"],
  publisher: { "@id": `${siteUrl.href}#organization` },
};

const WAYS = [
  { icon: Bot, title: "Ask your AI coding agent", text: "Copy one prompt. It names your form, its fields and the rules." },
  { icon: CodeXml, title: "Paste a ready-made form", text: "For site builders that allow custom HTML and JavaScript." },
  { icon: UserRound, title: "Send it to a developer", text: "The address, the key and an example, ready to forward." },
];

const CLIENTS = [
  { name: "Fieldwork Studio", kind: "Design and development", unread: 3, unassigned: 1, overdue: 0 },
  { name: "Northline", kind: "Architecture and interiors", unread: 1, unassigned: 0, overdue: 2 },
  { name: "Good Company", kind: "Independent retail", unread: 0, unassigned: 0, overdue: 0 },
];

const LIMITS = [
  { title: "It does not send your replies.", text: "It prepares a draft from your template. You read it and send it from your own email app." },
  { title: "It does not replace your website.", text: "Your site stays where it is. d3CRM receives what its form sends." },
  { title: "It does not forecast sales.", text: "The pipeline counts enquiries by status. It knows nothing about the value of a deal." },
];

const QUESTIONS: { q: string; a: ReactNode }[] = [
  { q: "Is this Formspree?", a: <>Form backends collect the submission and email it. d3CRM starts after that: an owner, a status, notes, a follow-up date, and a separate workspace for each client. See <Link href="/compare">how it compares</Link>.</> },
  { q: "Do I have to rebuild my form?", a: <>No, if your site can run a small custom script. The connection wizard can target a form element you already have. Read <Link href="/guides/connect-website-forms">how to connect a website form</Link>.</> },
  { q: "What does it cost?", a: <>One form with unlimited entries is free. If you need more forms, the workspace owner can choose a monthly subscription in Settings.</> },
  { q: "Does this replace my website?", a: <>Your website stays yours. d3CRM connects to it through an integration snippet or the form submission API.</> },
  { q: "Can I try it without an account?", a: <>Yes. The <Link href="/demo">interactive demo</Link> uses fictional enquiries. Try the inbox, pipeline, assignments, and follow-ups. Changes reset when you reload.</> },
  { q: "Can my clients have their own access?", a: <>Yes. Create a client workspace and invite the people who need it. Each workspace keeps its own forms, enquiries, and permissions.</> },
  { q: "Does d3CRM send replies to my leads?", a: <>The reply composer prepares a personalised draft. Copy it or open it in your email app. You review and send it yourself.</> },
];

export default function Home() {
  return (
    <div className="site">
      <SiteHeader quiet />
      <main id="main-content">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(SOFTWARE) }} />
        <section className="site-hero" aria-labelledby="product-title">
          <h1 id="product-title">Website forms. Shared&nbsp;inbox. <br />A clear next step.</h1>
          <p className="hero-description">Connect your website form. Assign enquiries to your team and track each follow-up.</p>
          <div className="actions">
            <Button asChild size="lg"><Link href="/demo">Try the live demo <ArrowRight size={16} aria-hidden="true" /></Link></Button>
            <Button asChild variant="outline" size="lg"><Link href="/sign-up">Create a workspace</Link></Button>
          </div>
          <p className="home-compared"><Link href="/compare">Compared with Formspree and HubSpot</Link></p>
        </section>
        <EnquiryDeskPreview />

        <Part
          id="product"
          title="Every enquiry has an owner and a date"
          text="No more “did anyone answer her?”. Each enquiry says who takes care of it, where it stands and when to go back to it. Notes stay with it."
          link={<Link className="link" href="/features">See the workflow <ArrowRight size={14} aria-hidden="true" /></Link>}
        >
          <div className="home-panel home-record">
            <div>
              <strong>Maya Reynolds</strong>
              <p>“We open in March and need a new home for our brand. Can we talk this week?”</p>
              <small>Note from Alex: called, wants to see two examples first.</small>
            </div>
            <Props>
              <Prop label="Status"><LeadStatus status="CONTACTED" /></Prop>
              <Prop label="Assigned to">Alex</Prop>
              <Prop label="Follow-up">Tomorrow</Prop>
              <Prop label="Form">Project enquiries</Prop>
            </Props>
          </div>
        </Part>

        <Part
          title="Use the form you already have"
          text="Connect your existing form or embed a generated one. A test tells you that it works before the first visitor writes."
          link={<Link className="link" href="/guides/connect-website-forms">Connect your website <ArrowRight size={14} aria-hidden="true" /></Link>}
        >
          <ul className="home-panel home-ways">
            {WAYS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </div>
              </li>
            ))}
          </ul>
        </Part>

        <Part
          id="agencies"
          title="A separate desk for every client"
          text="Do you look after the websites of others? Keep each client’s forms, enquiries, and team access in a workspace of its own, and see on one page where somebody is waiting."
          link={<Link className="link" href="/guides/manage-client-enquiries">Explore client workspaces <ArrowRight size={14} aria-hidden="true" /></Link>}
        >
          <div className="home-panel">
            <table className="home-clients">
              <thead>
                <tr><th scope="col">Client</th><th scope="col">Unread</th><th scope="col">Unassigned</th><th scope="col">Overdue</th></tr>
              </thead>
              <tbody>
                {CLIENTS.map(({ name, kind, ...counts }) => (
                  <tr key={name}>
                    <th scope="row">{name}<small>{kind}</small></th>
                    {Object.entries(counts).map(([label, count]) => (
                      <td key={label} className={!count ? "none" : label === "overdue" ? "danger" : undefined}>{count}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Part>

        <section className="home-plain" aria-labelledby="limits-title">
          <h2 id="limits-title">What d3CRM does not do</h2>
          <ul>
            {LIMITS.map(({ title, text }) => <li key={title}><strong>{title}</strong> {text}</li>)}
          </ul>
        </section>

        <section className="home-plain" aria-labelledby="questions-title">
          <h2 id="questions-title">Questions</h2>
          <Accordion type="single" collapsible>
            {QUESTIONS.map(({ q, a }, index) => (
              <AccordionItem value={`question-${index}`} key={q}>
                <AccordionTrigger>{q}</AccordionTrigger>
                <AccordionContent>{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <section className="home-ask">
          <h2>Try it with your next enquiry</h2>
          <p>The demo needs no account. A workspace with one form is free.</p>
          <div className="actions">
            <Button asChild size="lg"><Link href="/demo">Try the live demo <ArrowRight size={16} aria-hidden="true" /></Link></Button>
            <Button asChild variant="outline" size="lg"><Link href="/sign-up">Create a workspace</Link></Button>
          </div>
          <p className="home-more">Getting a website ready for launch? <Link href="/guides">Read the guides</Link> or <Link href="/tools">use the free tools</Link>.</p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

type PartProps = { id?: string; title: string; text: string; link: ReactNode; children: ReactNode };

/** A few words, and beside them a piece of the product. */
function Part({ id, title, text, link, children }: PartProps) {
  return (
    <section className="home-part" id={id}>
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
        {link}
      </div>
      {children}
    </section>
  );
}
