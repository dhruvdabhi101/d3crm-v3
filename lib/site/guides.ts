import { blogPaths } from "./blog.ts";

export const guides = [
  {
    slug: "connect-website-forms", title: "How to connect website contact forms to d3CRM",
    description: "Connect an existing website form to a shared enquiry inbox, test the connection, and capture campaign context without replacing your website.",
    intro: "d3CRM receives contact-form submissions from your existing website. Its connection wizard generates HTML and JavaScript for a new form, or a submit handler for an existing form. You need a website that supports custom JavaScript and a d3CRM workspace.",
    sections: [
      { title: "Create a form and match its fields", body: "Create a form in your workspace using the form builder, a template, or a reviewed AI-generated definition. Field IDs are the keys sent by your website: an email field with ID email needs a website control named email. Use email, number, checkbox, and other field types to match the values you collect. Keep required fields limited to the information needed to respond." },
      { title: "Configure access and make the form live", body: "Owners and admins can set allowed website origins and make a form live. An origin includes the protocol and host, such as https://example.com; a www address is a different origin. Copy the publishable key when it is created. It is visible to website visitors and identifies the form; it does not grant access to your workspace. Rotate a lost or replaced key and update the website snippet." },
      { title: "Generate and test your integration", body: "Open Connect website on the form. Choose complete HTML/JavaScript or a handler for an existing form ID. Add the generated test code on the actual website to check browser-origin rules and field validation. The test endpoint checks the payload without creating an enquiry or triggering email or webhooks. A dashboard check alone does not prove the snippet is installed on the website." },
      { title: "Switch to live mode", body: "Replace the test handler with the live handler. Keep one submit handler, show loading and success feedback, and preserve answers when a request fails. Submit one intentional test enquiry and confirm it reaches the inbox. Endpoint validation and notification delivery are separate checks. Use the form launch checklist before handing the website to a client." },
      { title: "Keep campaign context with the enquiry", body: "The generated snippet can include the landing page, referrer, and current-page UTM parameters in a separate _context object. Reports group submitted enquiries by reported source. This is enquiry attribution, not visitor analytics or advertising ROI. Avoid personal information in campaign names and page URLs; d3CRM strips query strings and fragments from stored page URLs." },
    ],
    related: "manage-client-enquiries",
  },
  {
    slug: "manage-client-enquiries", title: "How agencies can manage client website enquiries",
    description: "Set up separate client workspaces, assign website enquiries, and hand over access with d3CRM's existing roles and inbox workflows.",
    intro: "An agency can use d3CRM to look after enquiries from multiple client websites. Each client workspace has its own forms, enquiries, memberships, and settings. Your cross-client view includes only workspaces you can currently access.",
    sections: [
      { title: "Create a separate client workspace", body: "Verified owners and admins can create a client workspace from Clients. Creation makes you the new workspace owner. Your agency teammates are not automatically added: invite only the people who should see that client's enquiries. Open the client workspace before connecting its forms or changing its settings." },
      { title: "Choose the right role for each person", body: "Owners manage membership and ownership. Owners and admins manage forms and workspace settings. Members can work on enquiries, and viewers can read and export without editing. Give clients access to their own workspace and review membership before handing over a website. You can transfer ownership in Settings and choose whether to remain an admin." },
      { title: "Give incoming enquiries a clear owner", body: "Set each form to manual assignment, a default assignee, or round robin across selected writers. Automatic routing applies to new enquiries. If no eligible person remains in the routing pool, the enquiry stays unassigned. Use the unassigned inbox view to catch these cases and keep routing up to date as teammates leave." },
      { title: "Work the inbox and pipeline", body: "Search and filter by form, status, assignment, unread state, or follow-up due. Save private views for routines you repeat. The pipeline uses New, Contacted, Qualified, Won, Lost, and Spam. Its cards represent enquiries rather than deal values or revenue forecasts. Writers can update selected enquiries in a batch from the list." },
      { title: "Hand over a working process", body: "Confirm the live form reaches the correct inbox, check permissions, name a person responsible for new enquiries, and agree how often the team checks follow-ups. Export enquiries as CSV when the client needs a spreadsheet. Workspace plan limits and any configured billing remain separate for each client." },
    ],
    related: "follow-up-website-leads",
  },
  {
    slug: "follow-up-website-leads", title: "How to follow up on website leads with a shared inbox",
    description: "Use statuses, assignees, follow-up dates, reply templates, and saved inbox views to give every website enquiry a clear next step.",
    intro: "A contact form captures interest; a shared process makes the next action visible. d3CRM combines enquiry statuses, assignments, notes, reply drafts, and scheduled follow-ups so a small team can work from the same context.",
    sections: [
      { title: "Triage new enquiries", body: "Start with new or unread enquiries. Read the submitted answers, check same-email warnings for previous context, and assign a teammate. Same-email matches are prompts to review history, not proof that two submissions are duplicates. Mark irrelevant submissions as spam so they do not inflate the non-spam enquiry reports." },
      { title: "Prepare a useful first reply", body: "Use a workspace reply template or write a personalised draft. d3CRM can copy it or open your email app; it does not send replies automatically. Review the recipient, subject, and message before sending. Move the enquiry to Contacted when you have actually contacted the person, so the shared status reflects your work." },
      { title: "Schedule the next action", body: "Set a follow-up date and leave a note explaining the action. The agenda groups active enquiries into overdue, today, next seven days, and all scheduled. Dates use UTC. Won, Lost, and Spam enquiries are excluded. Changing a date schedules the task; it does not send a message or mark the lead contacted." },
      { title: "Build a repeatable daily view", body: "Save a private inbox view for assigned-to-me, unassigned, or follow-up-due enquiries. Review overdue items and today's agenda, then reschedule or clear dates after completing the next action. Saved views belong to their creator and do not expand workspace access." },
      { title: "Review the result", body: "Use Reports to review enquiry counts, current statuses, won enquiries, and reported campaign sources for a creation-date range. The lead-to-won rate describes that enquiry cohort, not website visitor conversion. First marked contacted measures the explicit status transition, not an independently tracked email or phone call." },
    ],
    related: "connect-website-forms",
  },
  {
    slug: "contact-form-emails-not-arriving", title: "Contact form emails not arriving: how to find the problem",
    description: "Check whether a website form accepted an enquiry, whether its notification was sent, and where to look when an email is missing.",
    intro: "A successful form submission and an email arriving in your inbox are separate events. Test each step with a message you can identify, and avoid entering a real customer's details in your test.",
    sections: [
      { title: "Send a controlled test", body: "Open the public form in a private browser window and submit a test with your own contact details. Note the time, page address, and the message shown after you submit. If the page reports an error or keeps loading, check the form integration and browser console with your website developer before investigating email." },
      { title: "Check where submissions are stored", body: "Look in your form provider's submission history, if it has one. A stored test shows that the provider received it; it does not prove that a notification was delivered. If there is no stored record, ask your website developer to check the form endpoint, validation errors, and website configuration. A missing historical message may not be recoverable if it was never stored." },
      { title: "Trace the notification", body: "Check the form's notification recipient and your spam or junk folder. Ask your mail provider or website host to trace the test using its time and recipient. They can check sending logs, domain authentication, and rejection or filtering. Fix the cause and repeat the test; changing the inbox alone may not resolve delivery." },
      { title: "Keep a shared record for the next enquiry", body: "If your website supports custom JavaScript, connect its form to d3CRM and send an intentional live test to confirm it reaches the enquiry inbox. The connection test alone does not create an enquiry. Optional email notifications depend on the deployment's configuration, so check those separately. d3CRM cannot recover enquiries that never reached it." },
    ],
    related: "connect-website-forms",
  },
  {
    slug: "website-leads-spreadsheet-to-inbox", title: "Move website leads from a spreadsheet to a shared inbox",
    description: "Set up a simple process for assigning website enquiries, recording contact, and keeping follow-ups visible to your team.",
    intro: "A spreadsheet can capture a list of enquiries, but a team also needs to know who will respond and what happens next. Start with a small process before moving your website form.",
    sections: [
      { title: "Agree on the minimum information", body: "Keep the enquiry, contact details, owner, status, and next action together. Decide who checks new enquiries and how often. Agree on a backup when that person is away. Collect only the form information you need to respond and keep your website's privacy notice current." },
      { title: "Connect the form and test it", body: "Create a form in d3CRM that matches the fields on your website. An owner or admin can use Connect website to generate code for a website that supports custom JavaScript. Test on the actual website, then send one intentional live enquiry and check that it appears in the right workspace." },
      { title: "Give each enquiry an owner and next action", body: "Assign the enquiry manually or configure a default assignee or round robin for new enquiries. Review the unassigned view in case nobody is eligible for automatic routing. Record notes and a follow-up date. The follow-up agenda uses UTC and does not send a message for you." },
      { title: "Keep your existing records accessible", body: "Keep the spreadsheet under your existing access and retention rules while you decide how to handle historical enquiries. Do not assume it will be imported into d3CRM. Export d3CRM enquiries to CSV when you need a spreadsheet, and check that your team can find the current record before retiring its old process." },
    ],
    related: "follow-up-website-leads",
  },
  {
    slug: "reduce-contact-form-spam", title: "How to reduce contact form spam without losing enquiries",
    description: "Separate suspicious submissions from genuine enquiries and test the safeguards on your website form.",
    intro: "Spam controls reduce unwanted submissions, but no single control catches everything. Test with a normal visitor's details and review suspicious messages before discarding them.",
    sections: [
      { title: "Check the source of the noise", body: "Look at a sample of unwanted messages in your form provider. Are they submissions through your form, or emails sent directly to your address? Form controls only apply to submissions that reach the form. Keep examples without following suspicious links, and ask your website developer or email provider for help if needed." },
      { title: "Use the available form safeguards", body: "The generated d3CRM HTML includes a hidden _gotcha honeypot. If you connect an existing form with the JavaScript handler, ask your developer to add that field too. The public endpoint also validates the stored field schema, applies request limits, and honours configured allowed origins. These controls do not guarantee that every spam message will be blocked. Origin restrictions are not a substitute for a secret key; the form's publishable key is visible on the website." },
      { title: "Review and mark spam", body: "Check the enquiry before marking it Spam, especially if a short message could be a genuine request. The Spam status removes an enquiry from non-spam reports and the active follow-up agenda. Use your team's review process to correct a mistaken status." },
      { title: "Test after changes", body: "Submit valid and invalid examples on your website with your own details. Confirm that a valid live test reaches the correct inbox and that visitors see a useful error when validation fails. If spam continues, ask your website developer about safeguards suited to your site and test that legitimate visitors can still submit." },
    ],
    related: "connect-website-forms",
  },
  {
    slug: "track-website-enquiry-sources", title: "How to track where website enquiries come from",
    description: "Tag campaign links, capture source information with form submissions, and interpret enquiry reports without treating them as visitor analytics.",
    intro: "A source report can help you see which tagged links led to submitted enquiries. It cannot tell you how many people visited your site or calculate advertising return on its own.",
    sections: [
      { title: "Choose a consistent naming scheme", body: "Use a source for the referring channel, a medium for the type of traffic, and a campaign for the initiative. Agree on names before publishing links so that similar campaigns are not split across labels. Do not put names, email addresses, or other personal information in campaign values or page URLs." },
      { title: "Create and check campaign links", body: "Use the campaign URL builder to add UTM parameters to a valid website address. Open the finished link and check that it reaches the intended page. Keep a record of where you use each link. The builder creates URLs; it does not install tracking or measure visits." },
      { title: "Connect context to the form", body: "The d3CRM connection wizard can include the current page's UTM parameters, landing page, and referrer with an enquiry. Test the actual path a visitor takes: parameters on an earlier page may not be present when the form is submitted. d3CRM does not add cookies or persist campaign parameters for you through this snippet." },
      { title: "Read reports with their limits", body: "Submit a live test from a tagged link with your own details and check the resulting enquiry and source report. Reports group submitted enquiries by the context received; untagged or missing information is possible. Use separate visitor and advertising data if you need conversion rates or return on spend." },
    ],
    related: "connect-website-forms",
  },
] as const;

export const publicPaths = ["/", "/demo", "/features", "/compare", "/guides", ...guides.map(guide => `/guides/${guide.slug}`), ...blogPaths, "/tools", "/tools/campaign-url-builder", "/tools/form-launch-checklist", "/privacy", "/terms", "/data-processing", "/account-data-notice"];
