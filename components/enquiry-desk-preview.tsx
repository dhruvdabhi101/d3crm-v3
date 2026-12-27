"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { LeadStatus } from "@/components/lead-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

type Enquiry = { id: number; name: string; text: string; status: "NEW" | "CONTACTED" | "QUALIFIED"; owner: string; next: string };

const PEOPLE = ["Unassigned", "Alex", "Jamie"];
const STEPS = ["No date", "Tomorrow", "In 3 days", "Next week"];
const SAMPLE: Enquiry[] = [
  { id: 1, name: "Jordan Lee", text: "Website for a growing team", status: "CONTACTED", owner: "Alex", next: "Tomorrow" },
  { id: 2, name: "Samira Khan", text: "Let’s talk about our launch", status: "QUALIFIED", owner: "Jamie", next: "Next week" },
];

/**
 * What d3CRM does, to try with your own hands: a form on somebody's website on the left,
 * and the inbox that receives it on the right. Everything stays in this page.
 */
export function EnquiryDeskPreview() {
  const [enquiries, setEnquiries] = useState(SAMPLE);
  const [sent, setSent] = useState(false);
  const last = useRef(SAMPLE.length);
  const newest = enquiries[0];

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim() || "Maya Reynolds";
    const text = String(form.get("message")).trim() || "A new home for our brand";
    last.current += 1;
    const enquiry: Enquiry = { id: last.current, name, text, status: "NEW", owner: PEOPLE[0], next: STEPS[0] };
    setEnquiries(current => [enquiry, ...current].slice(0, 5));
    setSent(true);
  }
  const change = (id: number, values: Partial<Enquiry>) => setEnquiries(current => current.map(enquiry => enquiry.id === id ? { ...enquiry, ...values } : enquiry));

  return (
    <figure className="story">
      <div className="story-frame">
        <div className="story-site">
          <p className="story-whose">A form on your website</p>
          <form className="story-form" onSubmit={send}>
            <h3>Tell us about your project</h3>
            {sent ? (
              <div className="story-thanks" role="status">
                <Check size={18} aria-hidden="true" />
                <p>Thank you. We will write to you soon.</p>
                <Button type="button" variant="outline" autoFocus onClick={() => setSent(false)}>Send another one</Button>
              </div>
            ) : (
              <>
                <Label className="field">
                  <span>Your name</span>
                  <Input name="name" defaultValue="Maya Reynolds" maxLength={60} autoComplete="off" autoFocus={enquiries.length > SAMPLE.length} />
                </Label>
                <Label className="field">
                  <span>What do you need?</span>
                  <Textarea name="message" rows={3} defaultValue="A new home for our brand" maxLength={160} />
                </Label>
                <button className="story-send">Send</button>
              </>
            )}
          </form>
        </div>
        <div className="story-desk">
          <header>
            <span className="story-whose">Your team’s inbox</span>
            <span className="count">{enquiries.length} enquiries</span>
          </header>
          <ul aria-label="Sample inbox">
            {enquiries.map(enquiry => (
              <li key={enquiry.id} data-new={enquiry.id > SAMPLE.length ? "" : undefined}>
                <div>
                  <strong>{enquiry.name}</strong>
                  <small>{enquiry.text}</small>
                </div>
                <LeadStatus status={enquiry.status} />
                <span className="story-owner" data-none={enquiry.owner === PEOPLE[0] ? "" : undefined}>{enquiry.owner}</span>
                <span className="story-owner" data-none={enquiry.next === STEPS[0] ? "" : undefined}>{enquiry.next}</span>
              </li>
            ))}
          </ul>
          <footer>
            {sent ? (
              <>
                <Label className="field">
                  <span>Who takes care of {newest.name.split(" ")[0]}?</span>
                  <NativeSelect aria-label={`Who takes care of ${newest.name.split(" ")[0]}?`} value={newest.owner} onChange={event => change(newest.id, { owner: event.target.value })}>
                    {PEOPLE.map(name => <NativeSelectOption key={name}>{name}</NativeSelectOption>)}
                  </NativeSelect>
                </Label>
                <Label className="field">
                  <span>When is the next step?</span>
                  <NativeSelect aria-label="When is the next step?" value={newest.next} onChange={event => change(newest.id, { next: event.target.value })}>
                    {STEPS.map(step => <NativeSelectOption key={step}>{step}</NativeSelectOption>)}
                  </NativeSelect>
                </Label>
              </>
            ) : (
              <p>Press Send in the form. The enquiry arrives here.</p>
            )}
            <Button asChild variant="ghost"><Link href="/demo">Open the full demo <ArrowRight size={14} aria-hidden="true" /></Link></Button>
          </footer>
        </div>
      </div>
      <figcaption className="site-note">Every name on this page is made up. Nothing you type here is sent.</figcaption>
    </figure>
  );
}
