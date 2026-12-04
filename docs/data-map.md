# Data map (record of processing)

The inventory of personal data d3CRM stores, who decides its use, and how long it is kept. Update this file in the same change as any schema, purpose, or retention change. The lawful grounds are characterised for Indian DPDP; EU/UK/California positions are in the privacy policy.

## d3CRM as Data Fiduciary (account data)

| Data | Purpose | Lawful ground | Storage | Access | Retention | Vendors |
| --- | --- | --- | --- | --- | --- | --- |
| Name, email, password hash when a password is set | Create and operate the account | Consent (signup or in-app re-acceptance, `lib/legal.ts` revision) | `User` row, Postgres | User; teammates within a workspace see name/email/role | Until account closure + erasure request | Hosting/DB/backup provider |
| Email-verification status, session version, recovery tokens | Authentication and recovery | Necessary for the contracted service | `User`, `AccountToken` (hashed) | User (own), system | Tokens expire immediately (cron purge) | Hosting/DB/backup provider |
| Google account identifier and sign-in opt-in date | Create an account with Google or match a connected Google account for sign-in. Google supplies the email, verification claim and, for Workspace accounts, hosted-domain claim. | Separate opt-in at signup or in Settings → Account | `User.googleSubject`, `User.googleConsentAt`, and versioned `GOOGLE_SIGN_IN` ledger entries | User (own account export), system | On withdrawal, d3CRM clears the identifier and opt-in date. Consent evidence follows the ledger retention below. The hosted-domain claim and Google tokens are used during authentication. | Google handles the sign-in request under its privacy policy. Stored data goes to the hosting/DB/backup provider. |
| AI connection approvals, workspace membership, OAuth credential hashes | Connect a user-selected AI app to workspace forms | User approval | `McpConnection` and `McpClient` | User (own connections and account export), system | Unused codes expire after 5 minutes. Connections expire after 30 days without refresh. Disconnect or membership deletion removes the grant immediately. Client registrations persist separately. | Hosting/DB/backup provider |
| Organization name, membership, role | Provide the workspace | Necessary for the contracted service | `Organization`, `OrganizationMember` | Workspace members per role | Until workspace/account closure | Hosting/DB/backup provider |
| Terms acceptance and consent evidence (`ConsentRecord`) | Prove consent per DPDP §6(10) | Legal accountability | Append-only table | User (via export), operator | Never purged while the account exists; deleted with the account | Hosting/DB/backup provider |
| Consent state columns (`termsAcceptedAt` etc.) | Fast current-state view of the ledger | Legal accountability | `User` columns | User (via export), operator | Same as the account | Hosting/DB/backup provider |
| Nominee details | Exercise of rights on death/incapacity (§14) | Consent (account consent covers it) | `User` columns | User, operator | Same as the account | Hosting/DB/backup provider |
| Privacy requests and grievances (`PrivacyRequest`) | Handle rights requests (§§11–14, Rule 14) | Legal obligation | `PrivacyRequest` table | User, operator | Resolved rows deleted 365 days after resolution (cron) | Hosting/DB/backup provider; privacy mailbox receives notification email |
| Billing identifiers (Stripe/Dodo) | Subscriptions | Contract necessity | `Organization` columns | Owner, operator | Until workspace closure; tax records as required by law | Dodo Payments / Stripe |
| Support correspondence | Answer support email | Legitimate service operation | Operator mailbox | Operator | Removed after resolution | Email provider |
| Activity log (actor IDs, actions) | Accountability and security (Rule 6 logging) | Security safeguard | `Activity` table | Workspace members | No automatic expiry; part of workspace records | Hosting/DB/backup provider |
| Rate-limit keys, request metadata | Abuse prevention (hashed, never raw) | Security safeguard | `RateLimit` (HMAC'd keys) | System only | Purged on expiry (cron) | Hosting/DB/backup provider |
| Delivery jobs (email bodies encrypted, webhook payloads) | Send transactional email and webhooks | Contract necessity | `OutboundDelivery` | System, operator for support | Sent/skipped rows: 30 days. **Failed: payload redacted after 7 days, row removed after 90 days.** Pending: until delivered or enquiry deleted | Resend; customer's webhook destinations |

## d3CRM as Data Processor (workspace content — the customer business is the Fiduciary)

| Data | Purpose | Instructions | Storage | Access | Retention | Vendors |
| --- | --- | --- | --- | --- | --- | --- |
| Enquiry answers, contact email, schema snapshots | Manage enquiries for the customer | Customer's form definitions and DPA | `Submission` rows | Workspace members per role | Until the customer deletes the enquiry or workspace; deletion cascades answers, notes, deliveries | Hosting/DB/backup provider; customer webhook destinations receive copies |
| Enquiry context (origin, truncated user-agent, hashed IP, attribution) | Abuse prevention and attribution for the customer | DPA + `/terms` §4 | `Submission` columns | Workspace members | Same as the enquiry | Hosting/DB/backup provider |
| Notes, assignments, statuses, follow-ups, reply templates, saved views | Workspace workflow | Customer's use | Workspace tables | Workspace members per role | Until the customer deletes them or the workspace | Hosting/DB/backup provider |
| Attachments | Deliver customer-chosen file fields | DPA | Object storage | Workspace members per role | Orphan cleanup after 1 hour; otherwise with the enquiry | Storage provider |
| Form metadata, fields, origins, and submission counts shared through MCP | Let AI apps view or manage forms | Workspace member approves access for one client and workspace | Form records stay in the workspace | Connected AI client per approved grant and current workspace role | Copies returned to the client follow that client’s retention policy | User-selected AI app |
| CSV exports, webhook deliveries, notification emails | Customer-requested outputs | Customer's configuration | Delivered copies leave d3CRM | Destination owner | Deletion is the customer's duty at those destinations | — |

The end visitor's consent, notice, and rights for enquiry data are the customer business's responsibility (`/terms` §4, form-launch checklist). d3CRM deliberately stores no visitor consent records and shows no visitor-facing consent UI — the customer's website owns that interaction.

## Retention enforcement (cron: `app/api/jobs/deliveries`)

| What | Window | Reference |
| --- | --- | --- |
| Expired `AccountToken`, `Invitation`, `RateLimit` rows | On expiry | existing job |
| Expired `McpConnection` rows | On expiry | existing job |
| Sent/skipped `OutboundDelivery` rows | 30 days | existing job |
| **Failed `OutboundDelivery` payloads (may hold full enquiry content)** | Redact at 7 days, delete row at 90 days | `RETENTION_DAYS` in `lib/privacy.ts` |
| **Resolved `PrivacyRequest` rows** | 365 days after resolution | `RETENTION_DAYS` in `lib/privacy.ts` |
| Orphaned attachment objects | 1 hour | `cleanUpAttachments` |

Backups: the operator must document the VPS backup expiry window and delete personal data from restored copies after an erasure is completed (see the operator punch list in `docs/dpdp-compliance.md`).
