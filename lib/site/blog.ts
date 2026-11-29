export const blogPosts = [
  {
    slug: "formspree-alternative-for-enquiry-follow-up",
    title: "A Formspree alternative for teams that follow up on enquiries",
    published: "2026-11-29",
    updated: "2026-11-29",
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
          "d3CRM does not send replies for you. When you write a reply, it opens in your own email app so you can check the recipient and wording before you send it. It is not a hosted form builder, so if you need multi-page surveys, quizzes, or file uploads, use a tool built for those. d3CRM also does not take payments.",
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
    related: "connect-website-forms",
  },
] as const;

export type BlogPost = (typeof blogPosts)[number];

export const blogPaths = ["/blog", ...blogPosts.map(post => `/blog/${post.slug}`)];
