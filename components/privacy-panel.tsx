"use client";
import { useConfirm } from "@/components/ui-providers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Link2, Download, FileWarning, LifeBuoy, Trash2, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState } from "react";
import { acceptNotices, fileGrievance, requestAccountErasure, saveNominee, updateProfileName, withdrawAccountConsent } from "@/lib/actions/privacy";

type ConsentSummary = {
  termsAcceptedAt: string | null;
  termsVersion: string | null;
  accountGrantedAt: string | null;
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

function utc(iso: string | null) {
  if (!iso) return null;
  return `${new Date(iso).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function Result({ error, success }: { error?: string; success?: string }) {
  if (error) return <Alert variant="destructive" className="form-error" role="alert"><AlertDescription>{error}</AlertDescription></Alert>;
  if (success) return <Alert className="form-success" role="status"><AlertDescription>{success}</AlertDescription></Alert>;
  return null;
}

function RequestKindLabel({ kind }: { kind: string }) {
  const labels: Record<string, string> = {
    ACCESS: "Data access",
    CORRECTION: "Correction",
    ERASURE: "Erasure",
    WITHDRAWAL: "Consent withdrawal",
    NOMINATION: "Nominee",
    GRIEVANCE: "Grievance",
  };
  return <>{labels[kind] ?? kind}</>;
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
  const confirm = useConfirm();
  const [noticeState, noticeAction, noticePending] = useActionState(acceptNotices, {});
  const [withdrawState, withdrawAction, withdrawPending] = useActionState(withdrawAccountConsent, {});
  const [nameState, nameAction, namePending] = useActionState(updateProfileName, {});
  const [nomineeState, nomineeAction, nomineePending] = useActionState(saveNominee, {});
  const [erasureState, erasureAction, erasurePending] = useActionState(requestAccountErasure, {});
  const [grievanceState, grievanceAction, grievancePending] = useActionState(fileGrievance, {});
  const accountConsentLive = Boolean(consent.accountGrantedAt) && !consent.accountWithdrawnAt;

  return <>
    {noticeState.success && !renotice && (
      <Alert className="form-success" role="status"><AlertDescription>{noticeState.success}</AlertDescription></Alert>
    )}
    {renotice && (
      <Card className="panel form-section privacy-renotice">
        <div className="section-heading">
          <div>
            <h2>Review the updated notice</h2>
            <p>The <Link href="/account-data-notice">Account Data Notice</Link> and <Link href="/terms">Terms of Service</Link> changed on {legalUpdated}. Confirm both choices to keep your account on the current revision.</p>
          </div>
        </div>
        <form action={noticeAction} className="settings-form">
          <input type="hidden" name="legalVersion" value={legalVersion} />
          <div className="legal-check">
            <Checkbox id="renotice-terms" name="acceptedTerms" required />
            <Label htmlFor="renotice-terms">I am at least 18, can act for this workspace, and agree to the <Link href="/terms" target="_blank" rel="noopener">Terms of Service</Link>, including the <Link href="/data-processing" target="_blank" rel="noopener">Data Processing Agreement</Link>.</Label>
          </div>
          <div className="legal-check">
            <Checkbox id="renotice-consent" name="accountConsent" required />
            <Label htmlFor="renotice-consent">I consent to using my name, email, password, and workspace details to operate my account as explained in the <Link href="/account-data-notice" target="_blank" rel="noopener">Account Data Notice</Link>. I can withdraw this consent at any time below or through the privacy contact.</Label>
          </div>
          <Button variant="default" className="button button-primary" disabled={noticePending}>
            {noticePending ? "Recording…" : "Confirm and continue"}
          </Button>
          <Result error={noticeState.error} success={noticeState.success} />
        </form>
      </Card>
    )}

    <Card className="panel form-section">
      <div className="section-heading">
        <div>
          <h2>Your consent</h2>
          <p>What you have agreed to, and when.</p>
        </div>
      </div>
      <div className="connection-form">
        <dl className="privacy-facts">
          <div>
            <dt>Terms of Service</dt>
            <dd>{consent.termsAcceptedAt ? <>Accepted {utc(consent.termsAcceptedAt)} · revision {consent.termsVersion}</> : "Not recorded"}</dd>
          </div>
          <div>
            <dt>Account data consent</dt>
            <dd>
              {consent.accountWithdrawnAt ? <>Withdrawn {utc(consent.accountWithdrawnAt)}</>
                : consent.accountGrantedAt ? <>Granted {utc(consent.accountGrantedAt)} · revision {legalVersion}</>
                : "Not granted"}
            </dd>
          </div>
          <div>
            <dt>Marketing or analytics consent</dt>
            <dd>Not requested. We send account email only (verification, password recovery, and enquiry alerts).</dd>
          </div>
        </dl>
        {withdrawState.success && (
          <Alert className="form-success" role="status"><AlertDescription>{withdrawState.success}</AlertDescription></Alert>
        )}
        {accountConsentLive && (
          <form action={withdrawAction} className="privacy-withdraw" onSubmit={async event => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            if (!await confirm("Withdraw account consent? Your account needs its data to operate, so we will arrange account closure. You keep access until the privacy contact confirms next steps.")) return;
            startTransition(() => withdrawAction(data));
          }}>
            <div className="legal-check">
              <Checkbox id="withdraw-confirm" name="confirm" />
              <Label htmlFor="withdraw-confirm">Withdraw my account-data consent and arrange account closure.</Label>
            </div>
            <Button variant="destructive" className="button button-secondary danger" disabled={withdrawPending}>
              <Trash2 size={15} />
              {withdrawPending ? "Withdrawing…" : "Withdraw consent"}
            </Button>
            <Result error={withdrawState.error} />
          </form>
        )}
        {consent.accountWithdrawnAt && (
          <p className="quiet-note">Consent is withdrawn. The privacy contact will email your account address to arrange account closure. Granting consent again on the current notice restores it.</p>
        )}
      </div>
    </Card>

    <Card className="panel form-section">
      <div className="section-heading">
        <div>
          <h2>Download your data</h2>
          <p>A JSON copy of the account data we hold about you, including your consent history, the processors we share it with, and your privacy requests.</p>
        </div>
      </div>
      <div className="connection-form">
        <Button variant="outline" className="button button-secondary" asChild>
          <Link href="/api/account/export"><Download size={16} />Download account data (JSON)</Link>
        </Button>
      </div>
    </Card>

    <Card className="panel form-section">
      <div className="section-heading">
        <div>
          <h2>Correct your details</h2>
          <p>Your name appears to teammates and on your activity. To change your sign-in email, contact the privacy contact.</p>
        </div>
      </div>
      <form action={nameAction} className="settings-form">
        <Label className="field">
          <span>Your name</span>
          <Input name="name" defaultValue={profile.name} required minLength={2} maxLength={80} />
        </Label>
        <Button variant="default" className="button button-primary" disabled={namePending}>
          {namePending ? "Saving…" : "Save name"}
        </Button>
        <Result error={nameState.error} success={nameState.success} />
      </form>
    </Card>

    <Card className="panel form-section">
      <div className="section-heading">
        <div>
          <h2>Nominate someone</h2>
          <p>Name a person who can exercise your rights if you die or cannot act for yourself. We verify the nomination with you before anyone may act on it.</p>
        </div>
      </div>
      {nominee.nominatedAt && (
        <dl className="privacy-facts">
          <div>
            <dt>Current nominee</dt>
            <dd>{nominee.name} · {nominee.email} · {nominee.relationship} · saved {utc(nominee.nominatedAt)}</dd>
          </div>
        </dl>
      )}
      <form action={nomineeAction} className="settings-form">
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
        <Button variant="default" className="button button-primary" disabled={nomineePending}>
          <UserRoundCheck size={16} />
          {nomineePending ? "Saving…" : nominee.nominatedAt ? "Replace nominee" : "Save nominee"}
        </Button>
        <Result error={nomineeState.error} success={nomineeState.success} />
      </form>
    </Card>

    <Card className="panel form-section">
      <div className="section-heading">
        <div>
          <h2>Request account erasure</h2>
          <p>We delete your account data everywhere we store it, except the narrow records a law requires us to keep. The privacy contact emails you first to verify your identity and confirm what is deleted and when.</p>
        </div>
      </div>
      <form action={erasureAction} className="settings-form">
        <Label className="field">
          <span>Anything we should know (optional)</span>
          <Textarea name="note" rows={3} maxLength={2000} />
          <small id="erasure-note-hint">For example: which workspace records must survive for your team.</small>
        </Label>
        <Button variant="destructive" className="button button-secondary danger" disabled={erasurePending}>
          <FileWarning size={16} />
          {erasurePending ? "Filing…" : "Request erasure"}
        </Button>
        <Result error={erasureState.error} success={erasureState.success} />
      </form>
    </Card>

    <Card className="panel form-section">
      <div className="section-heading">
        <div>
          <h2>File a grievance</h2>
          <p>We respond within {grievancePeriodDays} days and confirm by email. If it is not resolved by then, you can complain to the <a href="https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa">Data Protection Board</a>.</p>
        </div>
      </div>
      <form action={grievanceAction} className="settings-form">
        <Label className="field">
          <span>What went wrong?</span>
          <Textarea name="message" rows={4} required minLength={20} maxLength={5000} aria-describedby="grievance-hint" />
          <small id="grievance-hint">20–5,000 characters.</small>
        </Label>
        <Button variant="default" className="button button-primary" disabled={grievancePending}>
          <LifeBuoy size={16} />
          {grievancePending ? "Filing…" : "File grievance"}
        </Button>
        <Result error={grievanceState.error} success={grievanceState.success} />
      </form>
    </Card>

    {requests.length > 0 && (
      <Card className="panel form-section">
        <div className="section-heading">
          <div>
            <h2>Your privacy requests</h2>
            <p>Every request you file, its status, and its response deadline. Dates are shown in UTC.</p>
          </div>
        </div>
        <ul className="privacy-request-list">
          {requests.map(request => (
            <li key={request.id}>
              <span>
                <RequestKindLabel kind={request.kind} />
                <small>Filed {utc(request.createdAt)} · {request.status === "RESOLVED" ? "resolved" : `due ${utc(request.dueAt)}`}</small>
              </span>
              <em>{request.status === "RESOLVED" ? "Closed" : "Open"}</em>
            </li>
          ))}
        </ul>
        <p className="quiet-note privacy-contact-note">You can also reach the privacy contact directly from the <Link href="/privacy#contact">Privacy Policy</Link>. <Link2 size={14} aria-hidden className="privacy-link-icon" /></p>
      </Card>
    )}
  </>;
}
