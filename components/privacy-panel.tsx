"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Group, Row } from "@/components/page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/components/ui-providers";
import { useKeptForm } from "@/components/use-kept-form";
import { acceptNotices, fileGrievance, requestAccountErasure, saveNominee, updateProfileName, withdrawAccountConsent } from "@/lib/actions/privacy";

type ConsentSummary = {
  termsAcceptedAt: string | null;
  termsVersion: string | null;
  accountGrantedAt: string | null;
  accountVersion: string | null;
  accountWithdrawnAt: string | null;
};

type RequestRow = {
  id: string;
  kind: string;
  status: string;
  createdAt: string;
  dueAt: string;
};

type Nominee = {
  name: string | null;
  email: string | null;
  relationship: string | null;
  nominatedAt: string | null;
};

const REQUEST_KINDS: Record<string, string> = {
  ACCESS: "Data access",
  CORRECTION: "Correction",
  ERASURE: "Erasure",
  WITHDRAWAL: "Consent withdrawal",
  NOMINATION: "Nominee",
  GRIEVANCE: "Grievance",
};

function utc(iso: string | null) {
  if (!iso) return null;
  return `${new Date(iso).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function Result({ error, success }: { error?: string; success?: string }) {
  if (error) return <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>;
  if (success) return <Alert tone="good" role="status"><AlertDescription>{success}</AlertDescription></Alert>;
  return null;
}

type KeptForm = ReturnType<typeof useKeptForm>;

function Renotice({ notice, legalVersion, legalUpdated }: { notice: KeptForm; legalVersion: string; legalUpdated: string }) {
  return (
    <div className="privacy-review">
      <Group title="Review the updated notice">
        <div className="pad">
          <p>The <Link href="/account-data-notice">Account Data Notice</Link> and <Link href="/terms">Terms of Service</Link> changed on {legalUpdated}. Confirm both choices to keep your account on the current revision.</p>
          <form {...notice.form} className="form">
            <input type="hidden" name="legalVersion" value={legalVersion} />
            <div className="check">
              <Checkbox id="renotice-terms" name="acceptedTerms" required />
              <Label htmlFor="renotice-terms">I am at least 18, can act for this workspace, and agree to the <Link className="link" href="/terms" target="_blank" rel="noopener">Terms of Service</Link>, including the <Link className="link" href="/data-processing" target="_blank" rel="noopener">Data Processing Agreement</Link>.</Label>
            </div>
            <div className="check">
              <Checkbox id="renotice-consent" name="accountConsent" required />
              <Label htmlFor="renotice-consent">I consent to using my name, email, password, and workspace details to operate my account as explained in the <Link className="link" href="/account-data-notice" target="_blank" rel="noopener">Account Data Notice</Link>. I can withdraw this consent at any time below or through the privacy contact.</Label>
            </div>
            <Result error={notice.state.error} success={notice.state.success} />
            <Button disabled={notice.pending}>{notice.pending ? "Recording…" : "Confirm and continue"}</Button>
          </form>
        </div>
      </Group>
    </div>
  );
}

function Consent({ consent }: { consent: ConsentSummary }) {
  const confirm = useConfirm();
  const { state, pending, send, form } = useKeptForm(withdrawAccountConsent);
  const live = Boolean(consent.accountGrantedAt) && !consent.accountWithdrawnAt;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    // With the box unticked nothing is withdrawn, so there is nothing to ask about.
    if (data.get("confirm") !== "on") return send(data);
    const confirmed = await confirm({
      text: "Withdraw account consent? Your account needs its data to operate, so we will arrange account closure. You keep access until the privacy contact confirms next steps.",
      yes: "Withdraw consent",
      danger: true,
    });
    if (confirmed) send(data);
  }

  return (
    <Group title="Your consent" hint="What you have agreed to, and when.">
      <div className="pad">
        <dl className="props privacy-facts">
          <dt>Terms of Service</dt>
          <dd>{consent.termsAcceptedAt ? `Accepted ${utc(consent.termsAcceptedAt)} · revision ${consent.termsVersion}` : "Not recorded"}</dd>
          <dt>Account data consent</dt>
          <dd>
            {consent.accountWithdrawnAt ? `Withdrawn ${utc(consent.accountWithdrawnAt)}`
              : consent.accountGrantedAt ? `Granted ${utc(consent.accountGrantedAt)} · revision ${consent.accountVersion}`
              : "Not granted"}
          </dd>
          <dt>Marketing or analytics consent</dt>
          <dd>Not requested. We send account email only (verification, password recovery, and enquiry alerts).</dd>
        </dl>
        <Result success={state.success} />
        {consent.accountWithdrawnAt && (
          <p className="note">Consent is withdrawn. The privacy contact will email your account address to arrange account closure. Granting consent again on the current notice restores it.</p>
        )}
      </div>
      {live && (
        <div className="pad">
          <form {...form} onSubmit={submit} className="form">
            <div className="check">
              <Checkbox id="withdraw-confirm" name="confirm" />
              <Label htmlFor="withdraw-confirm">Withdraw my account-data consent and arrange account closure.</Label>
            </div>
            <Result error={state.error} />
            <Button variant="destructive" disabled={pending}>{pending ? "Withdrawing…" : "Withdraw consent"}</Button>
          </form>
        </div>
      )}
    </Group>
  );
}

function Download() {
  return (
    <Group title="Download your data" hint="A JSON copy of the account data we hold about you, including your consent history, the processors we share it with, and your privacy requests.">
      <div className="pad">
        {/* A plain link: the router must not fetch this file before it is asked for. */}
        <Button asChild variant="outline">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a file, not a page */}
          <a href="/api/account/export">Download account data (JSON)</a>
        </Button>
      </div>
    </Group>
  );
}

function ProfileName({ name }: { name: string }) {
  const { state, pending, form } = useKeptForm(updateProfileName);
  return (
    <Group title="Correct your details" hint="Your name appears to teammates and on your activity. To change your sign-in email, contact the privacy contact.">
      <div className="pad">
        <form {...form} className="settings-line">
          <Label className="field">
            <span>Your name</span>
            <Input name="name" defaultValue={name} required minLength={2} maxLength={80} />
          </Label>
          <Button variant="outline" disabled={pending}>{pending ? "Saving…" : "Save name"}</Button>
        </form>
        <Result error={state.error} success={state.success} />
      </div>
    </Group>
  );
}

function Nomination({ nominee }: { nominee: Nominee }) {
  const { state, pending, form } = useKeptForm(saveNominee, { clear: true });
  return (
    <Group title="Nominate someone" hint="Name a person who can exercise your rights if you die or cannot act for yourself. We verify the nomination with you before anyone may act on it.">
      <div className="pad">
        {nominee.nominatedAt && (
          <dl className="props privacy-facts">
            <dt>Current nominee</dt>
            <dd>{nominee.name} · {nominee.email} · {nominee.relationship} · saved {utc(nominee.nominatedAt)}</dd>
          </dl>
        )}
        <form {...form} className="form">
          <div className="fields">
            <Label className="field">
              <span>Nominee name</span>
              <Input name="nomineeName" required minLength={2} maxLength={80} />
            </Label>
            <Label className="field">
              <span>Nominee email</span>
              <Input name="nomineeEmail" type="email" required maxLength={254} />
            </Label>
            <Label className="field">
              <span>Relationship</span>
              <Input name="nomineeRelationship" placeholder="For example: spouse" required minLength={2} maxLength={80} />
            </Label>
          </div>
          <Result error={state.error} success={state.success} />
          <Button variant="outline" disabled={pending}>
            {pending ? "Saving…" : nominee.nominatedAt ? "Replace nominee" : "Save nominee"}
          </Button>
        </form>
      </div>
    </Group>
  );
}

function Erasure() {
  const { state, pending, form } = useKeptForm(requestAccountErasure, { clear: true });
  return (
    <Group title="Request account erasure" hint="We delete your account data everywhere we store it, except the narrow records a law requires us to keep. The privacy contact emails you first to verify your identity and confirm what is deleted and when.">
      <div className="pad">
        <form {...form} className="form">
          <Label className="field">
            <span>Anything we should know (optional)</span>
            <Textarea name="note" rows={3} maxLength={2000} aria-describedby="erasure-note-hint" />
            <small id="erasure-note-hint">For example: which workspace records must survive for your team.</small>
          </Label>
          <Result error={state.error} success={state.success} />
          <Button variant="destructive" disabled={pending}>{pending ? "Filing…" : "Request erasure"}</Button>
        </form>
      </div>
    </Group>
  );
}

function Grievance({ periodDays }: { periodDays: number }) {
  const { state, pending, form } = useKeptForm(fileGrievance, { clear: true });
  return (
    <Group
      title="File a grievance"
      hint={<>We respond within {periodDays} days and confirm by email. If it is not resolved by then, you can complain to the <a className="link" href="https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa">Data Protection Board</a>.</>}
    >
      <div className="pad">
        <form {...form} className="form">
          <Label className="field">
            <span>What went wrong?</span>
            <Textarea name="message" rows={4} required minLength={20} maxLength={5000} aria-describedby="grievance-hint" />
            <small id="grievance-hint">20–5,000 characters.</small>
          </Label>
          <Result error={state.error} success={state.success} />
          <Button variant="outline" disabled={pending}>{pending ? "Filing…" : "File grievance"}</Button>
        </form>
      </div>
    </Group>
  );
}

function Requests({ requests }: { requests: RequestRow[] }) {
  return (
    <Group
      title="Your privacy requests"
      hint={requests.length
        ? "Your latest requests, with their status and response deadline. Dates are shown in UTC."
        : "You have not filed a request. Anything you file above appears here with its status and response deadline."}
    >
      {requests.map(request => (
        <Row
          key={request.id}
          title={REQUEST_KINDS[request.kind] ?? request.kind}
          sub={`Filed ${utc(request.createdAt)} · ${request.status === "RESOLVED" ? "resolved" : `due ${utc(request.dueAt)}`}`}
        >
          <Badge tone={request.status === "RESOLVED" ? undefined : "warn"}>{request.status === "RESOLVED" ? "Closed" : "Open"}</Badge>
        </Row>
      ))}
      <div className="pad">
        <p className="note">You can also reach the privacy contact directly from the <Link href="/privacy#contact">Privacy Policy</Link>.</p>
      </div>
    </Group>
  );
}

export function PrivacyPanel({ renotice, legalVersion, legalUpdated, consent, profile, nominee, requests, grievancePeriodDays }: {
  renotice: boolean;
  legalVersion: string;
  legalUpdated: string;
  consent: ConsentSummary;
  profile: { name: string };
  nominee: Nominee;
  requests: RequestRow[];
  grievancePeriodDays: number;
}) {
  // Held here: the card it was sent from is gone once the answer arrives.
  const notice = useKeptForm(acceptNotices);
  return (
    <div className="settings">
      {notice.state.success && !renotice && <Result success={notice.state.success} />}
      {renotice && <Renotice notice={notice} legalVersion={legalVersion} legalUpdated={legalUpdated} />}
      <Consent consent={consent} />
      <Download />
      <ProfileName name={profile.name} />
      <Nomination nominee={nominee} />
      <Erasure />
      <Grievance periodDays={grievancePeriodDays} />
      <Requests requests={requests} />
    </div>
  );
}
