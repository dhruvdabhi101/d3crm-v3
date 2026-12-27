# AGENTS.md

How to work in d3CRM so the code stays consistent. Read this before changing anything. When this file and the code disagree, follow the code, then fix this file.

## Product

d3CRM is a contact-form CRM for small businesses and the agencies that build their websites. A visitor fills in a form on the customer's site, the enquiry lands in d3CRM, and the owner follows it up.

Write the product for an owner-operator who isn't technical. Use plain language, say what happens next, and never leave someone at a dead end.

## Stack

- Next.js 15 App Router, React 19, TypeScript (strict)
- PostgreSQL + Prisma 6 (`prisma/schema.prisma`, committed migrations only)
- NextAuth 4 (credentials, JWT sessions)
- shadcn/ui on Radix (`components/ui/*`), Tailwind v4, lucide-react icons
- Zod 4 for input parsing
- Node `node:test` for unit tests, Playwright for UI tests
- pnpm, Node ≥ 22

## Where things live

| What | Where | Notes |
| --- | --- | --- |
| Routes and pages | `app/(app)/*` workspace, `app/(auth)/*` sign-in flows, `app/(public)/*` marketing and legal | Pages are server components. They load data and compose components. |
| HTTP APIs | `app/api/**/route.ts` | Public submission API is versioned under `app/api/v1`. |
| Server actions | `lib/actions/<domain>.ts` | One file per domain. Start with `"use server"`. |
| Domain logic | `lib/<domain>.ts` or `lib/<domain>/*.ts` | Pure functions plus Prisma queries. No React. |
| Form schema, validation, integration | `lib/forms/*` | `types.ts`, `validate.ts`, `endpoint.ts`, `integration.ts`, `agent.ts` |
| Public site content and SEO | `lib/site/*` | Guides, tools, metadata helpers |
| Domain types | Next to the code that owns them | Example: `lib/forms/types.ts`, `lib/inbox-filters.ts`. Don't make a global `types/` dump. |
| Ambient or module type overrides | `types/*.d.ts` | Only for augmenting third-party modules (for example `next-auth.d.ts`) |
| Action state types | Exported from the action file | `export type FormActionState = { error?: string; success?: string; ... }` |
| Feature components | `components/<feature-name>.tsx` | kebab-case file, PascalCase export, one main component per file |
| Shared parts | `components/page.tsx`, `lead-status.tsx`, `ui-providers.tsx` | `Page`, `Group`, `Row`, `Empty`, `Props`, `Figures`, `Pager`; the status circle; `useConfirm` |
| Primitive UI | `components/ui/*` | Radix behaviour from shadcn, without Tailwind classes. The look comes from `data-slot` and classes in `app/styles`. |
| Styles | `app/styles/*` | See CSS below |
| Unit tests | `lib/**/*.test.ts` next to the module | Security and permission tests live in `lib/security/*.test.ts` |
| UI tests | `tests/ui/*.spec.ts` | Need an isolated local `_test` database (see Testing) |
| Scripts | `scripts/*` | Seeding, integration, and migration checks |
| Design reviews | `docs/design-audit-YYYY-MM-DD/` | README plus screenshots |

### Rules for each layer

- **Pages** (`app/**/page.tsx`): check access first (`requireRole` or `getCurrentContext` from `lib/permissions`), always scope queries by `organizationId`, then render. Keep business rules out of pages. If a page computes something non-trivial, move it to `lib/`.
- **Server actions** (`lib/actions/*`): this order every time:
  1. `requireRole(...)` and, where needed, check `user.emailVerifiedAt`
  2. `rateLimit(...)` for anything that writes or sends
  3. Parse input (Zod or the domain parser)
  4. Write with `db` (use `db.$transaction` for multi-step writes)
  5. `revalidatePath(...)`, never `("/", "layout")`: it also throws away the guides and posts, which are made at build time and then answer 404. Use `("/(app)", "layout")`
  6. Return a state object

  Catch `RequestError` and return `{ error: error.message }`. Re-throw anything else. Never return raw Prisma errors to the client.
- **Domain modules** (`lib/*`): no `"use client"`, no React. Code that must run under `node --test` imports siblings with explicit `.ts` extensions (`import { parseFormSchema } from "./validate.ts"`). Other code uses the `@/` alias.
- **Client components**: add `"use client"` only when the component needs state, effects, or browser APIs. Push it to the smallest component you can.

## TypeScript

- `strict` is on. No `any`. Use `unknown` and narrow it.
- Use `type` aliases (the codebase doesn't use `interface`).
- Derive types from constants: `export const FIELD_TYPES = [...] as const; export type FieldType = (typeof FIELD_TYPES)[number];`
- Derive input types from Zod schemas with `z.infer`.
- Use Prisma enums (`Role`, `FormStatus`, `LeadStatus`) instead of string literals when comparing database values.

## Security invariants (never break these)

- Every query on tenant data filters by the current `organizationId`.
- Publishable form keys are stored hashed and shown only once (on creation or rotation).
- The public submission endpoint validates against the stored schema, enforces payload limits, honours the `_gotcha` honeypot and origin allowlists, and is rate-limited.
- CSV exports stay formula-injection safe.
- Webhook secrets are encrypted at rest. Webhook URLs go through `webhookUrl()`.
- Production uses `prisma migrate deploy` only. Never use `db push` against a shared or production database.
- Never invent metrics, testimonials, or customer counts in product or marketing copy.

## The patch on Next.js

`patches/next@15.5.31.patch` repairs two faults in the React that ships inside Next 15.5. pnpm applies it on install.

1. A wake-up that arrives while React is drawing was dropped. A save went through and the button stayed on "Saving…" for ever, in about one of nine saves. Newer React has the same line (`pingSuspendedRoot`).
2. A page could fail to hydrate (error 418) and draw twice.

When you upgrade Next, remove the patch and its lines in `pnpm-workspace.yaml`, then save an enquiry and add a note 50 times each on a production build and see whether the button always comes back.

## Cloudflare in front

Cloudflare rewrites the email addresses it finds in a page, and React then draws that page twice (error 418). A new signed-in route goes into `PRIVATE_PAGES` in `next.config.ts`, which switches it off. On a public page, print an address the way `LegalContact` does.

## CSS

d3CRM looks like the other d3tech apps (d3desk, Baki, Otlo, Patrak): a grey rail, a white page, thin lines between rows instead of cards, small type, one filled button on a screen, a side panel to add or edit. Only the green accent is its own.

`app/layout.tsx` loads three files. They only import others:

1. **`app/ui.css`**: Tailwind and the few of our tokens that it knows by name.
2. **`app/globals.css`**: the base in `app/styles/`, shared by every screen: `tokens`, `base`, `controls`, `shell`, `lists`, `overlays`, `parts`.
3. **`app/brand.css`**: one file for each area in `app/styles/`: `overview` (with search and the demo), `inbox`, `forms`, `office` (settings and access), `reports` (with clients, templates and activity), `account` (sign-in pages), `site` (public pages). `app/landing.css` belongs to the home page alone.

### Writing styles

- **Start from the base.** `.bar`, `.group`, `.entry`, `.list`, `.record`, `.props`, `.figures`, `.toolbar`, `.jump`, `.chips`, `.switch`, `.board`, `.form`, `.fields`, `.field`, `.actions`, `.empty`, `.tag`, `.callout` cover most screens. `components/page.tsx` has them as components.
- **New styles** go into the file of their area, inside its `@layer components`, with semantic class names that begin with the feature (`.story-desk`, `.week-track`).
- **Use tokens, not raw values.** Colours, radius, heights and motion come from `app/styles/tokens.css`. A colour that is missing gets a name there or once at the top of your file.
- **Controls** are `--control` high: small with a mouse, 44px on touch. Text in fields is 16px on phones, so that iOS does not zoom.
- **Tailwind utilities** only for a one-off layout.
- **Digits**: `tabular-nums` is set where numbers stand in a column, not on the page, because Inter then widens the hyphen in "follow-up".
- **Layout**: CSS grid with `minmax(0, 1fr)` tracks, `min-width: 0` on children that hold text or code, `overflow-wrap: anywhere` for user content, URLs and keys. The rail becomes a dock at 760px.
- **States**: every interactive element needs hover (inside `@media (hover: hover) and (pointer: fine)`), `:focus-visible`, active and disabled. Show chosen states with `[aria-current]`, `[aria-pressed]`, `[data-state]` or `:has(:checked)`. Never by colour alone.
- **Motion**: only `transform`, `opacity` and colours, with `--quick` or `--panel`. `base.css` turns it off for people who prefer less.
- **No horizontal scroll** at 320, 375, 414 or 768px wide.

## Components and UX

- **JSX layout**: write new or substantially changed components on multiple lines, one block per element, so diffs stay readable. Don't reformat untouched files just for style.
- **Every workspace screen is a `<Page>`** with its title, count and actions in the bar. Rows run edge to edge; prose, forms and settings use `layout="narrow"` or `"padded"`.
- **Reuse before you build**: the parts of `components/page.tsx`, `LeadStatus`, `StatusPill`, `CopyButton`, and the primitives.
- **One filled button on a screen.** Others are `outline` or `ghost`. Adding or editing one thing opens in a `Sheet`.
- **Ask before what is hard to undo** with `useConfirm()({ text, yes, danger })`: the first sentence is the question, `yes` is the action's own name.
- **Say that it worked** with `toast("…")` when the screen does not show it.
- **Forms**: always use a `<Label className="field">` wrapper with a visible label. Put help text in `<small id>` linked by `aria-describedby`. Show errors in `<Alert variant="destructive" role="alert">` and success in `role="status"`.
- **Multi-step flows** follow the setup-guide pattern (`components/integration-wizard.tsx`): a step rail with `aria-current="step"`, one panel at a time, Back and Continue in a footer, and a "Step N of M" live region on mobile.
- **Choices**: use native radio, checkbox, or select inputs (styled), not `div`s with click handlers.
- **Dates**: follow-ups and connection times are shown in **UTC** and labelled "UTC".
- **Copy**: write short sentences in the second person ("your website"). Name what happens next. Error messages say what went wrong and how to fix it. No eyebrow-label clutter, and no marketing filler inside the workspace. Titles stand alone by default; add supporting text only when it supplies a decision, constraint, consequence, or next action that the controls do not explain. Keep counts, dates, field instructions, error recovery, and consent text.

## AI handoff prompts

`lib/forms/agent.ts` builds the prompts users paste into their AI tools. Keep them sectioned with Markdown headings (context, configuration, rules, done-when). Keep every validation rule in step with `lib/forms/validate.ts`. Update `lib/forms/agent.test.ts` whenever the prompt contract changes.

## Testing and checks

Run these before you call any change done:

```bash
pnpm typecheck
pnpm lint            # .claude/worktrees is noisy; lint changed files with: npx eslint <files>
pnpm test            # unit tests (node:test)
```

UI tests need the local Postgres and an isolated database whose name ends in `_test`:

```bash
docker compose up -d postgres
set -a && . ./.env.test && set +a && export NEXTAUTH_URL=http://127.0.0.1:3100
npx prisma migrate deploy && npx next dev -p 3100 -H 127.0.0.1 &
npx playwright test
```

Add or extend a test whenever you change permissions, validation, the public API, or a user flow covered in `tests/ui`.

## Git and deploy

- Write commit messages as a short imperative summary, one logical change per commit.
- Schema changes need a committed migration created with `pnpm db:migrate`.
- `pnpm build` runs `prisma generate`, `prisma migrate deploy`, and `next build`.

### Production (VPS)

The app lives in `/var/www/d3crm-v3`, owned by the `d3crm` user. It runs under that user's own pm2 daemon (`PM2_HOME=/var/lib/d3crm/.pm2`) as the process `d3crm`, which runs `next start` on `127.0.0.1:3000` behind https://d3crm.tech. A separate root pm2 daemon runs unrelated apps; never touch it.

**Run every command as `d3crm`, never as root.** Production builds only a clean checkout at the exact commit fetched from `origin/main`. Push application changes through the repository. Keep production environment files on the server. The deployment script stops on local edits, untracked files, unexpected ignored files, and server-only commits.

```bash
sudo -u d3crm -H bash -lc 'set -eo pipefail
  cd /var/www/d3crm-v3
  git fetch origin main
  deploy_script=$(git show FETCH_HEAD:scripts/deploy-vps.sh)
  bash -c "$deploy_script"'
```

The script records the reloaded commit in `/var/lib/d3crm/deployed-revision`. After a deploy, check that `/` and `/sign-in` return 200 on https://d3crm.tech, then read `pm2 logs d3crm --err --lines 20 --nostream` with the same `PM2_HOME`. To roll back, check out the previous deployed commit, restore `/var/lib/d3crm/next-backup` to `.next`, reload `d3crm`, and update the revision file after a successful reload. Return to a clean `main` before the next normal deploy.
