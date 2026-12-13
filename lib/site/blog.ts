export const blogPosts = [
  {
    slug: "formspree-alternative-for-enquiry-follow-up",
    title: "Formspree alternative for following up on enquiries",
    published: "2026-11-29",
    updated: "2026-12-05",
    description: "Formspree gets form submissions into an inbox. d3CRM also gives each enquiry an owner, a status, and a follow-up date. Here is how to choose.",
    intro: "A form backend is enough when one person reads every message. If several people reply to enquiries, or you look after client websites, you also need to know who owns each enquiry and when it should be followed up. This article explains where a form backend stops and where d3CRM starts.",
    sections: [
      {
        title: "What does a form backend do well?",
        paragraphs: [
          "A form backend such as Formspree receives submissions from a website form and passes them on, usually by email, without a server of your own. You keep your existing form, point it at the service, and read the messages it sends. For a website that one person answers, that can be all the process you need.",
        ],
      },
      {
        title: "When does a shared inbox stop working?",
        paragraphs: [
          "A shared inbox stops working once more than one person handles enquiries. Someone forwards an email to a colleague, someone else copies it into a spreadsheet, and nobody can tell whether the visitor has already been contacted. A message that arrived on Tuesday can sit unanswered for a week because nothing reminds anyone to check it.",
          "A submission list shows what came in. It does not show who is responsible, what has been done, or what happens next. That gap is what a follow-up process fills.",
        ],
      },
      {
        title: "How does d3CRM handle the follow-up?",
        paragraphs: [
          "d3CRM receives each submission from your website form into a shared inbox for your workspace. You can assign an enquiry to a teammate manually, to a default person, or in rotation across the people you choose. Each enquiry moves through a status pipeline: New, Contacted, Qualified, Won, Lost, or Spam.",
          "Your team can add notes, check earlier enquiries from the same email address, and set a follow-up date with a note about the next action. The follow-up agenda groups active enquiries into overdue, today, and the next seven days. Dates are shown in UTC, so check the time zone when you plan your day.",
        ],
      },
      {
        title: "How do I connect my existing form and test it?",
        paragraphs: [
          "Use the connection wizard if your website supports custom JavaScript. It generates a submit handler for your existing form, or complete HTML and JavaScript for a new one. Before going live, run the dry-run check. It sends your payload to a test endpoint, which checks the key, the allowed website origin, and the field rules without creating an enquiry, sending email, or firing a webhook.",
          "When the test passes, swap in the live handler and submit one enquiry with your own details. Confirm it reaches the right inbox before you hand the site over. The generated code includes a honeypot field, and you can restrict which website addresses may submit to each form.",
        ],
      },
      {
        title: "What does d3CRM not do?",
        paragraphs: [
          "When you write a reply in d3CRM, it opens in your email app for you to review and send. Formspree's paid plans offer larger and more numerous attachments. With private storage configured, d3CRM accepts up to three PDF, JPG, or PNG files with a combined limit of 4 MB per enquiry. Use a hosted builder if you also need multi-page surveys, quizzes, or visitor payments.",
          "Your website needs to support custom JavaScript for the generated snippet. If it does not, a form backend or a hosted form may be the simpler choice.",
        ],
      },
      {
        title: "Which tool fits your team?",
        paragraphs: [
          "Stay with a form backend if one person reads every message, email is enough, and nobody needs to track status or follow-up dates. Switch to d3CRM if enquiries need an owner, several people share the work, or you look after client websites and want each client's enquiries kept separate.",
        ],
        table: {
          headers: ["Question", "Form backend", "d3CRM"],
          rows: [
            ["Does it receive submissions from my website form?", "Yes", "Yes"],
            ["Does each enquiry have an owner?", "Usually not; submissions are a shared list", "Yes: manual, default, or round robin"],
            ["Can I track status and follow-up dates?", "Usually through another tool", "Yes: status pipeline and an overdue agenda"],
            ["Are client websites kept separate?", "Depends on the plan or a separate account", "Yes: one workspace per client"],
            ["Does it send replies automatically?", "Not the core model", "No: drafts open in your email app"],
          ],
        },
        after: "The full comparison of form backends, hosted builders, and full CRMs is on the compare page.",
      },
      {
        title: "How do I move from Formspree without losing enquiries?",
        paragraphs: [
          "Create a form in d3CRM with field IDs that match the names on your website. Connect it, run the dry-run check on the live website, and switch to the live handler. Submit one test with your own details and confirm it appears in d3CRM.",
          "Keep the old form backend running until you have seen live enquiries arrive in d3CRM. Then set your assignment rules and follow-up routine, and tell the team where enquiries now go. Old submissions stay in Formspree unless you export them, so keep those records until your team no longer needs them.",
        ],
      },
    ],
    related: "reduce-contact-form-spam",
    sources: [
      { title: "Formspree file upload limits", href: "https://help.formspree.io/articles/building-your-form/file-uploads/" },
      { title: "Formspree's Google Sheets integration", href: "https://help.formspree.io/articles/plugins/use-google-sheets-to-send-your-submissions-to-a-spreadsheet" },
    ],
  },
  {
    slug: "basin-vs-d3crm-for-client-website-enquiries",
    title: "Basin vs d3CRM for client website enquiries",
    published: "2026-12-05",
    updated: "2026-12-05",
    description: "Compare Basin and d3CRM for agency handoffs, file uploads, automatic confirmations, and following up on enquiries.",
    intro: "Basin handles website submissions, filters spam, and forwards messages to the tools your clients already use. d3CRM gives each client a workspace where their team can assign enquiries, add notes, and see when a follow-up is due.",
    sections: [
      {
        title: "What does the client take over?",
        paragraphs: [
          "With Basin, you can keep the existing website form and connect its submissions to tools such as Google Sheets. Basin also offers autoresponses, so you can confirm receipt by email. This works well when the client already has a place to manage conversations.",
          "In d3CRM, give each client a workspace and invite their team. Choose a default assignee, let enquiries rotate between teammates, or let the client assign them by hand. You can transfer ownership at handoff, and the client's enquiry history and scheduled follow-ups stay in the workspace.",
        ],
      },
      {
        title: "How big are your attachments?",
        paragraphs: [
          "Basin documents a limit of 100 MB per file, subject to your plan's storage allowance. That matters if a client's site collects portfolios or long documents. With private storage configured, d3CRM accepts up to three PDF, JPG, or PNG files with a combined limit of 4 MB per enquiry. The workspace owner downloads them from the enquiry.",
        ],
      },
      {
        title: "What should you check before handing over the site?",
        paragraphs: [
          "Test from the client's real website with the d3CRM connection wizard. The test checks the form key, origin, and fields without creating an enquiry. After you switch to live code, submit a message and have the person who will handle it check their inbox, find the enquiry, and set a follow-up. Keep any older Basin submissions accessible to the client during the switch.",
        ],
      },
    ],
    related: "manage-client-enquiries",
    sources: [
      { title: "How Basin works", href: "https://docs.usebasin.com/getting-started/how-basin-works/" },
      { title: "Basin's file upload limits", href: "https://docs.usebasin.com/creating-forms/file-uploads/" },
    ],
  },
  {
    slug: "web3forms-vs-d3crm-for-contact-forms",
    title: "Web3Forms vs d3CRM for contact forms",
    published: "2026-12-05",
    updated: "2026-12-05",
    description: "Decide between Web3Forms email delivery and a d3CRM inbox your team can use to share enquiry follow-up.",
    intro: "Web3Forms is a short route from an HTML contact form to your email inbox. If several people follow up on those messages, d3CRM gives them one place to see who owns each enquiry and when it needs attention.",
    sections: [
      {
        title: "Can you change the form's HTML?",
        paragraphs: [
          "Web3Forms supports a plain HTML form with a custom thank-you page. Its free plan lists hCaptcha, and its paid plans add options such as autoresponders and third-party integrations. If you can edit HTML but your website builder blocks custom scripts, its HTML setup is worth checking first.",
          "The d3CRM connection wizard generates JavaScript for the form you already have or a complete HTML form with its script. You can choose a thank-you page on your site when you generate the live code. People see a message below the form if you leave that field blank.",
        ],
      },
      {
        title: "Who replies when you are away?",
        paragraphs: [
          "If you handle every message yourself, email may cover the whole job. When the team shares enquiries, d3CRM lets you assign a backup, keep notes on the enquiry, and see overdue follow-ups. Reply templates open drafts in your own email app for you to send.",
        ],
      },
      {
        title: "How do you switch the form?",
        paragraphs: [
          "Match the d3CRM field IDs to the names used on your existing form. Run the generated test on your site. Replace the old form handler with the live code and submit a sample using your own details. Check where the browser lands and have the person responsible confirm that the enquiry reached them.",
        ],
      },
    ],
    related: "contact-form-emails-not-arriving",
    sources: [
      { title: "Web3Forms plans and features", href: "https://web3forms.com/pricing" },
      { title: "Web3Forms custom redirects", href: "https://docs.web3forms.com/getting-started/customizations/redirection" },
    ],
  },
  {
    slug: "forminit-getform-vs-d3crm",
    title: "Forminit (formerly Getform) vs d3CRM",
    published: "2026-12-05",
    updated: "2026-12-05",
    description: "Compare Forminit's submission automations with d3CRM's enquiry assignment, status, and follow-up tools.",
    intro: "Getform became Forminit in January 2026. Your existing Getform endpoint can keep working. If you are revisiting the setup, start with what needs to happen after someone submits the form.",
    sections: [
      {
        title: "Does the submission go to another tool?",
        paragraphs: [
          "Forminit stores submissions, validates fields, and lets you configure actions such as a confirmation email, a Slack notification, or a new Google Sheets row. It also documents file uploads up to 25 MB per submission. Check your plan if you rely on a particular action or upload limit.",
          "d3CRM can notify teammates, export enquiries to CSV, and send signed webhooks. If you need to recreate a workflow that writes directly to Google Sheets or sends a confirmation email to the visitor, include that integration when you plan the move.",
        ],
      },
      {
        title: "Who is responsible once it lands?",
        paragraphs: [
          "Forminit's inbox includes internal notes, and its workflows can update a submission's status. In d3CRM, your team can see the enquiry's assignee, status, notes, and follow-up date in one inbox. When a visitor comes back using the same email address, teammates can check earlier enquiries in the same workspace before replying.",
        ],
      },
      {
        title: "What should stay connected during a move?",
        paragraphs: [
          "List everything the existing endpoint triggers, including emails and spreadsheet updates. Test the new endpoint before replacing the old form code. Then send a live enquiry, check its assignment, and confirm that each tool you still depend on received what it needs. Keep your historical submissions accessible during the switch.",
        ],
      },
    ],
    related: "connect-website-forms",
    sources: [
      { title: "Getform's name change", href: "https://forminit.com/blog/getform-is-now-forminit/" },
      { title: "Forminit's form backend and workflows", href: "https://forminit.com/docs/why-forminit/" },
      { title: "Forminit's inbox features by plan", href: "https://forminit.com/pricing/" },
    ],
  },
] as const;

export type BlogPost = (typeof blogPosts)[number];

export const blogPaths = ["/blog", ...blogPosts.map(post => `/blog/${post.slug}`)];
