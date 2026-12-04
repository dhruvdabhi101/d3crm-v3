# DPDP compliance status

Reviewed on 29 November 2026 against the DPDP Act 2023 and the DPDP Rules, 2025 (G.S.R. 846(E)), planning for the core duties commencing 13 May 2027. This maps the compliance checklist to what the code does today, and separates what only an operator or lawyer can do. It is not legal advice; have Indian privacy counsel review the lawful-ground choices and the DPA before relying on it.

d3CRM has two roles under the Act. For **account data** (signup, login, billing, support) the operator is the Data Fiduciary: the duties in this document apply directly. For **workspace content** (customers' enquiries, notes, templates) the customer business is the Fiduciary and d3CRM is a Data Processor: those duties reach d3CRM through the published DPA, and customers get their obligations through `/terms` §4 and the form-launch checklist. No marketing emails, no third-party analytics, and no AI training on customer data exist anywhere in the product, so no consent is requested or needed for them.

## Checklist status

### A. Foundations

1. **Data inventory** — `docs/data-map.md` records each data category, purpose, lawful ground, role, storage, access, retention, and vendors. Update it in the same change as any schema or purpose change.
2. **Lawful grounds per purpose** — account data runs on explicit consent (signup checkboxes or Settings → Privacy re-acceptance, both pinned to the notice revision). Security logging, abuse prevention, and legal-essential records use the Act's other grounds, as documented in the privacy policy's "Purposes and legal grounds" section. **Operator task:** have counsel confirm the Section 7 characterisations.
3. **Data minimisation** — the account schema collects name, email, password, workspace name only. Enquiry context stores hashed IPs, truncated user agents, and query-stripped URLs. Optional erasure notes are capped at 2,000 characters.
4. **Privacy contact** — `LEGAL_*` environment settings feed every legal page and every request notification email. **Operator task:** the six settings must hold verified facts and a monitored mailbox (see "Operator punch list" below).

### B. Notice and consent

5. **Itemised notice at the point of consent** — `/account-data-notice` lists each item, its purpose, and the withdrawal route; signup shows it beside the consent checkbox and requires a literal-true, version-pinned grant. The notice revision lives in `lib/legal.ts` (`legalVersion`); material changes bump it and force re-acceptance.
6. **Free, specific, informed, unconditional consent** — two separate unchecked checkboxes (`acceptedTerms`, `accountConsent`); the server rejects absent/false/stale values (`lib/registration.ts`, `noticeAcceptanceSchema`).
7. **Consent records as evidence** — the `ConsentRecord` table is an append-only ledger (purpose, action, notice version, channel, hashed IP, truncated user agent, timestamp), written at signup (`app/api/auth/register/route.ts`) and at every later grant or withdrawal (`lib/actions/privacy.ts`). The legacy `termsAcceptedAt`/`accountConsentAt` columns remain as the fast current-state view.
8. **Withdrawal as easy as giving** — Settings → Privacy offers a one-action withdrawal button where consent was granted. Withdrawal appends a WITHDRAW ledger row, opens a closure request in the register, and notifies the privacy-contact mailbox. Email withdrawal remains available.
9. **Consent Manager readiness** — consent state is exposed as (purpose, action, version) ledger rows; a Consent Manager integration can read and write them without touching the legacy columns. No integration is built until registered Consent Managers exist.
10. **Re-notify existing users** — `needsRenotice` (lib/privacy.ts) drives an in-app banner for every user whose acceptance is missing or not on the current revision, including pre-October-2026 accounts whose fields are NULL (never backfilled — asserted by `scripts/migration.test.ts`). The notice revision was bumped to `2026-11-29` with the in-app withdrawal routes, so every existing user sees the banner once.

**Optional Google sign-in** uses its own notice revision and affirmative opt-in at signup or in Settings → Account. The consent ledger records grants and withdrawals. Withdrawal from that screen or as part of account-consent withdrawal clears the stored Google identifier. Users can set a password by verified email. The operator needs to confirm Google's terms and role for this sign-in integration, document the relevant processing locations and any applicable transfer requirements, and make the requested notice languages available through the privacy contact.

### C. Data Principal rights

11. **Access** — self-service JSON download at `/api/account/export` (account data, consent history, privacy requests, recent activity, and the processors data is shared with). Rate-limited, no-store.
12. **Correction, completion, erasure** — self-service name correction in Settings → Privacy; email changes go through the privacy contact (sign-in identity). Erasure is a verified request flow: the user files it in-app, the operator confirms identity by email and completes deletion per the erasure runbook in `docs/privacy-readiness.md` §4, closing the request with `scripts/privacy-requests.ts --resolve`. Workspaces' own business records stay under each workspace's control.
13. **Nomination** — in-app nominee form (name, email, relationship) stored on the account and registered for verification; verified before anyone may act on it.
14. **How to make requests** — published on `/privacy` and `/account-data-notice`: in-app routes plus the privacy contact. The grievance period published is 90 days.
15. **Grievance redressal** — in-app grievance form files a `PrivacyRequest` with a 90-day due date; the privacy-contact mailbox is notified through the encrypted delivery queue; the operator works the register with `scripts/privacy-requests.ts`. Every request and its deadline is visible to the user in Settings → Privacy.

### D. Retention and erasure

16. **Retention per purpose** — the cron job (`app/api/jobs/deliveries`) now enforces: expired tokens/invitations/rate-limit rows immediately, sent-or-skipped delivery rows after 30 days, **failed delivery payload redaction after 7 days and row removal after 90 days** (these payloads hold full enquiry content), resolved privacy requests one year after resolution. Windows are defined in `lib/privacy.ts` (`RETENTION_DAYS`) and documented in `docs/data-map.md`. Enquiries, activity, and other workspace content stay until the owning workspace deletes them — that is the processor role working on documented instructions.
17. **Special retention rules** — d3CRM is not an e-commerce, gaming, or social-media platform, so the 3-year inactivity rule does not apply. Security-relevant logs (activity, rate-limit and delivery records) exceed one year. **Operator task:** confirm the VPS access/audit log setup satisfies the 180-day CERT-In direction.

### E. Security safeguards

18. **Rule 6 minimums** — in place: bcrypt password hashing; per-tenant `organizationId` scoping on every query; RBAC with `requireRole`; email verification; rate limiting with HMAC'd keys; IP addresses stored only as HMAC hashes; webhook URLs validated by `webhookUrl()` (SSRF guard); webhook secrets and queued email bodies encrypted at rest with AES-256-GCM; form keys stored hashed and shown once; origin allowlists and honeypot on the public endpoint; formula-injection-safe CSV. **Operator tasks:** MFA and least-privilege on the VPS and hosting accounts, database/backup encryption at rest, and periodic review — these are infrastructure-side and cannot be committed to the repo.

### F. Breach response

19. **Runbook** — `docs/breach-runbook.md` covers the timelines (CERT-In 6 hours, DPDP Board intimation without delay plus detailed report within 72 hours), notification templates, and a rehearsal cadence. **Operator tasks:** keep the contact list current, run the drill, and keep provider incident contacts reachable.

### G. Vendors and transfers

20. **Inbound processor DPAs** — providers in use: hosting/database/backup (per `LEGAL_INFRASTRUCTURE_PROVIDERS`), Resend (email), Dodo Payments/Stripe (billing). **Operator task:** sign a DPA with each and keep a sub-processor register with 30-day change notices.
21. **Outbound DPA** — published at `/data-processing`; customers accept it as part of signup. **Operator task:** counsel review of the terms and indemnities.
22. **Cross-border transfers** — Section 16 allows transfers unless the destination is on a government-notified negative list (none notified yet). **Operator task:** track the list; check sectoral localisation rules (RBI payment data) if billing scope changes.

### H. Children and special cases

23. **Children** — accounts are 18+ (signup attestation, `/terms`, privacy policy). No verifiable parental-consent flow is built because minors are not accepted; if that ever changes, age gating and verifiable parental consent (Rule 10) must be built before opening signups to them.
24. **SDF status** — no designation exists as of this review; the Act's SDF duties (Rule 13) do not apply yet. If designated: India-resident DPO, independent audits, annual DPIA, algorithmic due diligence. Enterprise customers may ask DPIA-style questions regardless; answer from this document.

## Penalties at stake

₹250 crore for failing security safeguards, ₹200 crore for failing breach notification or children's duties, ₹50 crore for other provisions. The security and breach items are where the code and the operator checklist above concentrate.

## Operator punch list (only a human can do these)

1. Fill the six `LEGAL_*` settings in the production `.env` with verified facts (operator name, postal address, monitored privacy mailbox, grievance contact, actual infrastructure providers, processing locations). Registration stays closed (503) until they are valid — that is deliberate fail-closed behaviour.
2. Sign DPAs with the hosting/database/backup provider, Resend, and Dodo Payments/Stripe; maintain the sub-processor register and the 30-day change-notice process.
3. Have Indian privacy counsel review: the Section 7 characterisations, the DPA terms, and the erasure/closure runbook (including the backup expiry window — backups on the VPS must have a documented expiry, and a completed erasure must trigger deletion after any restore).
4. Decide who is on call for the breach runbook, populate the contact list, and run one rehearsal before 13 May 2027.
5. Keep the 90-day grievance SLA monitored: the cron delivers the notification emails; run `scripts/privacy-requests.ts` (or watch the mailbox) and resolve requests after replying.
6. Confirm VPS-level logging satisfies the CERT-In 180-day direction and that staff access to the production database is logged, least-privilege, and MFA-protected.

## What to check before every release after this

`pnpm typecheck`, `pnpm lint` (changed files), `pnpm test`, and for schema or notice changes: update `docs/data-map.md` in the same commit, bump `lib/legal.ts` for material notice changes, and extend the tests in `lib/privacy.test.ts` and `tests/ui/legal.spec.ts` when the contracts change.
