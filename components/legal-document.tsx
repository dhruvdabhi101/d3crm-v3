import Link from "next/link";
import { Children, isValidElement, type ReactNode } from "react";
import { Contents } from "@/app/(public)/_parts/contents";
import { legalUpdated, legalVersion } from "@/lib/legal";
import { legalProfile } from "@/lib/legal-contact";

const documents = [
  { href: "/privacy", title: "Privacy Policy" },
  { href: "/terms", title: "Terms of Service" },
  { href: "/data-processing", title: "Data Processing Agreement" },
  { href: "/account-data-notice", title: "Account Data Notice" },
];

const contactTitle = "Operator and privacy contact";

type SectionProps = { id: string; title: string; children: ReactNode };

export function LegalSection({ id, title, children }: SectionProps) {
  return (
    <section id={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** The contents list is read from the sections themselves, so the two cannot drift apart. */
function contentsOf(children: ReactNode) {
  const sections = Children.toArray(children).flatMap((child) =>
    isValidElement<SectionProps>(child) && child.type === LegalSection ? [{ id: child.props.id, title: child.props.title }] : [],
  );
  return [...sections, { id: "contact", title: contactTitle }];
}

export function LegalDocument({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <article>
      <header className="site-title">
        <h1>{title}</h1>
        <p>{intro}</p>
        <p className="site-dates">
          Version {legalVersion}. Last updated: {legalUpdated}. Effective when published; contractual terms require acceptance.
        </p>
      </header>
      <div className="site-reading">
        <div className="site-aside">
          <nav className="site-documents" aria-label="Legal documents">
            {documents.map((entry) => (
              <Link key={entry.href} href={entry.href} aria-current={entry.title === title ? "page" : undefined}>
                {entry.title}
              </Link>
            ))}
          </nav>
          <Contents items={contentsOf(children)} />
        </div>
        <div className="site-prose">
          {!legalProfile() && (
            <p className="callout warn" role="status">
              New account registration is not yet open. The operator’s identity, contact details, and processing locations will be published before registration opens.
            </p>
          )}
          {children}
        </div>
      </div>
    </article>
  );
}

const escaped = (text: string) => text.replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);

export function LegalContact() {
  const profile = legalProfile();
  return (
    <section id="contact">
      <h2>{contactTitle}</h2>
      {profile ? (
        <>
          <p>
            d3CRM is operated by <strong>{profile.name}</strong>.
          </p>
          <address>{profile.address}</address>
          {/* Cloudflare hides addresses in a public page from robots by rewriting them. React does not compare
              what stands in __html; otherwise it would find other text than it sent and draw the page twice. */}
          <p
            suppressHydrationWarning
            dangerouslySetInnerHTML={{
              __html: `Privacy requests, account-consent withdrawal, complaints, and legal notices: <a href="mailto:${escaped(profile.email)}">${escaped(profile.email)}</a>. Grievance contact: ${escaped(profile.grievanceContact)}.`,
            }}
          />
        </>
      ) : (
        <p>The operator’s public contact details are pending. New registrations remain closed until these details are available.</p>
      )}
      <p>If your enquiry was submitted on another business’s website, contact that business first: it decides how to use your enquiry. You can also contact the d3CRM operator for help identifying the responsible workspace. We verify identity and authority proportionately before disclosing, changing, or deleting records.</p>
    </section>
  );
}
