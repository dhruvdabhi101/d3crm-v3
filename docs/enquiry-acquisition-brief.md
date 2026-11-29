# Finding people who need to manage website enquiries

Research checked 29 November 2026. These are hypotheses for acquisition, not estimates of search demand. Recheck competitor plans before publishing comparisons.

## Audience and evidence

- **Owner with missing form emails.** A WordPress user reports a successful form message without an email and asks how to find missed requests. The support discussion recommends checking stored submissions and mail logs. Another report describes a missing notification recipient. These are individual reports, not evidence of how often the problem occurs. Sources: [Contact Form 7 support thread](https://wordpress.org/support/topic/contact-form-7-emails-received/) and [notification recipient support thread](https://wordpress.org/support/topic/inbox-not-receiving-emails-from-contact-form/). Lead with the troubleshooting guide. Explain that d3CRM only stores enquiries after a form is connected and cannot repair an existing email configuration or recover unstored messages.
- **Small team tracking website leads manually.** The likely task is deciding who replies and what happens next. This is a product hypothesis to validate in interviews, not a measured pain claim. Offer the spreadsheet-to-inbox guide and demo. Ask where the team records ownership, follow-up dates, and completed replies today.
- **Agency handing over a website.** The likely task is proving that a client's form reaches the right place and that the right people have access. This is a product hypothesis. Offer the existing agency guide and launch checklist. Ask who owns the inbox after launch and how they test delivery.
- **Owner running campaigns.** The likely task is connecting enquiries to tagged campaigns. This is a product hypothesis. Offer the source-tracking guide and URL builder. Be explicit that d3CRM reports submitted enquiry context, not visits, conversion rate, or advertising ROI.

## Alternatives and positioning

Formspree and Basin each list 50 submissions per month on their free plans. Formspree Personal lists 200 for US$15 billed monthly. Web3Forms lists 250 submissions per month on Free and includes team collaboration on Pro. This makes 100 a reasonable starting allowance for an enquiries inbox, with richer free capture available elsewhere. The $10 upgrade is a pricing hypothesis. Judge it against what owners pay for assignment and follow-up after a form has been connected. [Formspree plans](https://formspree.io/plans), [Basin pricing](https://usebasin.com/pricing), [Web3Forms pricing](https://web3forms.com/pricing)

Dodo’s listed standard fees imply $0.85 on a $10 domestic US card subscription transaction, leaving $9.15 before other charges or costs. Track attachment storage, notification costs, and enquiries per paid workspace before treating unlimited volume as a proven long-term offer. [Dodo Payments pricing](https://dodopayments.com/pricing)

Netlify’s support guide collects recurring questions about missing submissions, JavaScript forms, and email notifications. A Next.js site owner reported getting success feedback without seeing any submissions in the dashboard. This suggests a search opportunity around testing the entire route from the website to the inbox. [Netlify support guide](https://answers.netlify.com/t/support-guide-debugging-support-and-help-for-netlify-forms-start-here/49479), [Next.js site owner’s report](https://answers.netlify.com/t/dont-see-any-form-submissions-in-netlify-ui-despite-success-nextjs/159298)

HubSpot's [free CRM page](https://www.hubspot.com/products/crm) states that its free CRM supports up to two users and 1,000 contacts. Its [non-HubSpot forms documentation](https://knowledge.hubspot.com/forms/use-non-hubspot-forms) says capture depends on its tracking code and can collect partial attempts. HubSpot offers a broader CRM; d3CRM's narrower proposition is a shared workflow for enquiries from a connected website form. Both approaches require testing on the real site.

Zoho describes a [free CRM edition](https://www.zoho.com/crm/what-is-zoho-crm-free-edition.html) with three users and one webform per module, alongside sales CRM features. Zoho Forms lists [three forms and 500 submissions per month on its free plan](https://www.zoho.com/forms/plan-comparison.html), while its CRM Forms integration is listed on paid plans. These are different products and limits. Avoid implying the free CRM has no forms or that d3CRM is automatically cheaper.

Contact Form 7's [documentation](https://contactform7.com/additional-settings/) describes storage through Flamingo. The support thread above makes clear that storing a submission does not fix notification delivery. A storage plugin can suit a WordPress owner who only needs a local record. d3CRM is relevant when that owner also wants assignment, statuses, and follow-up dates in a shared workspace, and the site supports its custom JavaScript integration.

## First experiments

| Search to test in Search Console | Page to send people to | First useful action |
| --- | --- | --- |
| contact form not sending emails, website form says sent but no email | [Missing form emails](/guides/contact-form-emails-not-arriving) | Trace a test enquiry from the website to stored submissions and email |
| track website enquiries in a spreadsheet, shared inbox for website leads | [Spreadsheet handoff](/guides/website-leads-spreadsheet-to-inbox) | Decide who owns the next reply for one enquiry |
| Formspree alternative for a team, CRM for website contact forms | [Comparison](/compare) | Try the shared inbox in the demo |
| client website handoff checklist, test a client contact form | [Form launch checklist](/tools/form-launch-checklist) | Run a live delivery test before handoff |

1. Publish the missing-email guide and connect it to the existing setup guide and demo. Answer the troubleshooting question before introducing the product. Share it only where community rules permit, in response to an actual question. Do not send unsolicited messages.
2. Publish the spreadsheet, spam, and source guides for distinct jobs. Link each to the appropriate setup or follow-up guide. Use the launch checklist as a useful next step rather than a forced signup.
3. Speak with a small number of consenting website owners and agencies. Ask them to walk through the last enquiry from submission to response. Record where they checked it, who owned it, what broke, and which alternatives they already use. Do not present interview feedback as representative demand.
4. If search impressions show comparison intent, expand the existing comparison page with a tested cutover checklist for Formspree or Netlify Forms users. Start with a test form and confirm the first enquiry, assignment, and notification before changing the live endpoint. Preserve historical records in the original tool or export them there. Offer this checklist to agencies already doing client handoffs and ask whether they would use it on their next launch.

## Validation

Before launching, record a baseline and the measurement period. In Search Console, track indexed guide pages, impressions, clicks, and query groups. These are discovery signals, not proof of demand or customers. In privacy-respecting site analytics, if configured, track guide visits and clicks to the setup guide, demo, and signup. Confirm consent and event collection before relying on the data.

For activation, count new workspaces that create a form, complete a website-side test, and receive their first intentional live enquiry. Distinguish endpoint checks from live enquiries. For retention, review whether the same workspace returns to manage enquiries or follow-ups in a later agreed period. Use aggregate counts and avoid placing contact details or campaign personal data in analytics. Attribution across these steps may require instrumentation that does not yet exist; verify the available events before reporting a funnel.

After a fixed review period, compare each guide's discovery, next-step clicks, and verified activation with its baseline. Review the queries and a few consenting user interviews before expanding a topic. Low clicks may mean weak positioning; missing events or low indexing may also explain them. Do not infer a cause from counts alone.
