# SEO, AEO, and GEO checklist (2027)

Source: https://www.seowebplanet.com/seo-aeo-geo-checklist-2027/ (item wording was taken from a summary of the page, so check the original when you review it).

Work the sections in order: technical issues block everything else.

Status key:
- **Done**: implemented in the repo and checked by `scripts/seo-audit.ts` or unit tests.
- **Partly**: the repo side is done; a step outside the codebase remains.
- **Manual**: needs an account, a decision, or ongoing work outside the code.

Run the audit against the local server or production:

```bash
node --experimental-strip-types scripts/seo-audit.ts http://127.0.0.1:3100
node --experimental-strip-types scripts/seo-audit.ts https://d3crm.tech
```

## 1. Technical SEO

| # | Item | Status | Where / next step |
| --- | --- | --- | --- |
| 1 | Indexing and crawl directives | Partly | `app/robots.ts` and `app/sitemap.ts` list every public page; the audit checks both. Submit the sitemap in Google Search Console and Bing Webmaster Tools, then inspect `/`, `/compare`, and `/blog/...` with URL Inspection. |
| 2 | Crawl errors | Done | The audit follows every internal link on public pages and fails on any non-200. Run it before each release. |
| 3 | Page experience (LCP, INP, CLS) | Manual | Run PageSpeed Insights on `/`, `/features`, and a guide after deploy, using mobile. Not measured here. |
| 4 | JavaScript rendering | Done | The audit checks that each page has one non-empty `h1` in the server HTML, before any JavaScript runs. |
| 5 | Structured data | Done | `Organization`, `WebSite`, `SoftwareApplication`, `TechArticle`, `BlogPosting`, `Article`, and `BreadcrumbList` match visible content. The audit checks that JSON-LD parses. Validate with the Rich Results Test after deploy. No FAQ markup is added, because it duplicates visible content and rich results for it are limited. |

## 2. On-page SEO

| # | Item | Status | Where / next step |
| --- | --- | --- | --- |
| 6 | Intent mapping | Manual | Priority pages and their intent: `/` (buyers choosing a website enquiry tool), `/compare` (buyers choosing between form tools), `/blog/formspree-alternative-for-enquiry-follow-up` (teams comparing Formspree), `/guides/*` (existing users setting up). Review when a new page is added. |
| 7 | Metadata and internal links | Done | The audit fails on duplicate or missing titles and descriptions, and warns when a title is over 70 characters or a description is outside 50 to 160 characters. Guides and blog posts link to related pages. |
| 8 | Freshness | Partly | Blog posts carry `published` and `updated` dates, shown on the page and in the sitemap. Guides have no dates yet. Review facts quarterly; the pricing note on `/compare` says it reflects October 2026. |
| 9 | Original evidence | Manual | Needs first-hand material: real screenshots from a live customer workspace, verified numbers, or a documented case study. Do not add invented figures (AGENTS.md). |
| 10 | Quality review | Manual | Consolidate thin or overlapping pages when they are found. `/features` and `/compare` overlap on the workflow; review them together. |

## 3. AEO

| # | Item | Status | Where / next step |
| --- | --- | --- | --- |
| 11 | Direct answers | Done | Each blog section starts with a direct answer to its question heading. Guide sections are written the same way. |
| 12 | Helpful formats | Done | The blog post has a comparison table; `/compare` has the full table. Lists and tables are used only where they help. |
| 13 | Structure | Done | Blog headings are questions. Every page has one `h1`. |
| 14 | Source quality | Manual | Competitor descriptions (Formspree, Getform, and others) come from their public materials as of the date shown. Check each claim against the vendor's current documentation before each review. |
| 15 | Company clarity | Partly | The name, description, and `Organization` schema are consistent in code. Google Business Profile and other profiles must use the same name and service list. |

## 4. GEO

| # | Item | Status | Where / next step |
| --- | --- | --- | --- |
| 16 | AI visibility tests | Manual | Monthly log below. |
| 17 | Accessible content | Done (plus one manual step) | `app/robots.ts` names `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Claude-User`, `Googlebot`, and `Bingbot`, and allows public pages. The audit checks each group. Manual: in Search Console, confirm the site is not opted out of Search generative AI features. |
| 18 | Entity consistency | Partly | Use the same company name, description, and service list on LinkedIn, Google Business Profile, and any directory profiles. Add `sameAs` links to the `Organization` schema only after those profiles exist. |
| 19 | Third-party evidence | Manual | Earn mentions from publications, associations, and directories. Record each one in the monthly log. Do not buy links or create fake reviews. |
| 20 | Referral measurement | Manual | Needs a decision on analytics first (see below). Form enquiries already store landing page, referrer, and UTM values in the CRM. |

## 5. Authority and performance

| # | Item | Status | Where / next step |
| --- | --- | --- | --- |
| 21 | Credibility (E-E-A-T) | Manual | Add a named author and reviewer to posts once real people can stand behind them. The blog currently shows the company name only. |
| 22 | Links and PR | Manual | Relevant editorial links only. Review referring domains monthly. |
| 23 | Analytics | Manual, decision needed | The site has no analytics. The privacy policy describes only necessary cookies, so adding GA4 or another tracker needs a privacy-policy update and consent handling first. |
| 24 | Outcome KPIs | Manual | Track branded and non-branded search separately, and lead quality from the CRM (won, lost, spam). |
| 25 | Monthly review | Manual | Use the log below. |

## Monthly log

### AI visibility tests (item 16)

Run the same prompts each month, in a fresh chat, with search on. Record the platform, date, location, prompt, brands mentioned, and cited URLs.

| Date | Platform | Location | Prompt | Brands mentioned | Cited URLs |
| --- | --- | --- | --- | --- | --- |
|  |  |  | What are good Formspree alternatives with a shared inbox and lead assignment? |  |  |
|  |  |  | What should a small web agency use to collect and follow up on client website enquiries? |  |  |

### Action log (item 25)

| Date | Finding (technical / content / AI visibility) | Action | Owner | Status |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |
