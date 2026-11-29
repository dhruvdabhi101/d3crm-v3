# Personal data breach runbook

For any confirmed or reasonably suspected breach of personal data held by d3CRM — account data (the operator is Data Fiduciary) or workspace content (the operator is Data Processor for the customer business). Rehearse this once per quarter; the first time you run it should not be a real incident.

## Clocks that start immediately

| Duty | Deadline | Who it goes to | Legal basis |
| --- | --- | --- | --- |
| CERT-In incident report | **6 hours** from noticing | CERT-In (singraham@cert-in.org.in / incident@cert-in.org.in, phone +91 1800 11 6938) | CERT-In directions (still in force) |
| First notice to affected users | **Without delay** | Each affected account holder / each affected customer | DPDP Section 8(6), Rule 7 |
| Intimation to the Data Protection Board | **Without delay** | The Board | DPDP Rule 7(3) |
| Detailed report to the Board | **72 hours** | The Board | DPDP Rule 7(4) |
| Notice to the customer (processor incidents) | **Without delay**, so the customer can meet its own clocks | Each affected customer business | DPA / Section 8(2) |

DPDP breach notification has no "risk of harm" threshold: every personal data breach is notifiable. Do not wait for a full investigation before sending the first notices.

## First 60 minutes

1. **Contain.** Rotate exposed secrets (form keys via rotation, webhook secrets via `rotateSecret`, `NEXTAUTH_SECRET` if auth is implicated), revoke sessions (`sessionVersion` bump), firewall the affected host, snapshot evidence before cleaning up.
2. **Start a log.** Timestamped notes of every action; this becomes the 72-hour report's evidence.
3. **Identify the on-call owner** from the contact list below. One person owns the clock; others execute.
4. **Scope the blast radius.** Which tenants, which data categories (see `docs/data-map.md`), which time window, whether backups are affected.

## Notices to send

To affected users (email from the privacy mailbox, same day):

> Subject: Security incident affecting your d3CRM account
>
> What happened: [nature of the breach]. It affected [extent — which data, how many records] between [timing], and originated from [location/system].
> Likely consequences: [e.g. exposure of the email address and enquiry history].
> What we are doing: [containment, fix, monitoring].
> What you can do: [e.g. change your password, watch for phishing]. You lose no rights because of this incident.
> Contact: [privacy contact email and grievance contact].

To the Board (without delay — intimation):

> d3CRM reports a personal data breach involving [categories of data, approximate number of data principals and fiduciaries affected, timing, likely cause, containment status]. A detailed report follows within 72 hours.

To the Board (within 72 hours — detailed report): facts of the breach, cause and whether it was reported to other bodies, mitigation and containment completed, findings on who caused it, remedial measures planned, and proof that affected users were told.

To the customer (processor role, without delay): what of their workspace content was affected, the containment status, and what they must do for their own users.

## Contact list (fill before rehearsal, keep current)

| Role | Who | Reach at |
| --- | --- | --- |
| On-call owner | [name] | [phone] |
| Privacy contact mailbox | [LEGAL_CONTACT_EMAIL] | monitored daily |
| Grievance contact | [LEGAL_GRIEVANCE_CONTACT] | [email/phone] |
| Infrastructure provider incident line | [hosting/DB provider] | [provider's incident contact] |
| Email provider (Resend) | — | https://resend.com/support |
| Billing provider (Dodo/Stripe) | — | [provider incident contact] |
| Indian privacy counsel | [firm] | [phone] |

## Aftermath

- Fix the root cause; note it in the log.
- File the complete log (notices, timestamps, report) with the compliance records.
- If any affected data belongs to a workspace customer, confirm in writing that they were notified and their users were informed.
- Post-incident review within 2 weeks: what shortened the response next time.

## Practice drill (quarterly, 30 minutes)

Pick a hypothetical: "the production database backup bucket was public for a week." Walk the runbook: who is the owner, what do you contain, who writes the user notice, when does the 6-hour CERT-In clock expire, what is in the 72-hour report, which customers get processor notices. Fix whatever the drill finds missing — contacts that are stale, templates that don't fit, access you can't actually revoke.
