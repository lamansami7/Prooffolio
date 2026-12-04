# Prooffolio

**Build Your Work. Prove Your Skills.**

Prooffolio is a full-stack developer portfolio platform. It helps students, self-taught
developers and junior engineers turn real project work — repositories, test reports,
release notes, deployment notes and the decisions behind them — into a public portfolio
that makes claims it can back up.

It is not a résumé skin. Every project carries its own evidence, every metric on the
dashboard is computed from recorded data, and the public page is rendered from server-side
visibility rules rather than client-side filtering.

- **Tagline:** Build Your Work. Prove Your Skills.
- **Licence:** MIT
- **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase
  (Postgres, Auth, Storage, RLS), GitHub REST API, `@react-pdf/renderer`
- **Repository:** <https://github.com/lamansami7/Prooffolio>

---

## Table of contents

1. [What works today](#what-works-today)
2. [Two ways to run it](#two-ways-to-run-it)
3. [Feature overview](#feature-overview)
4. [Screenshots](#screenshots)
5. [Architecture](#architecture)
6. [Local installation](#local-installation)
7. [Environment configuration](#environment-configuration)
8. [Supabase setup](#supabase-setup)
9. [GitHub OAuth setup](#github-oauth-setup)
10. [Database migrations](#database-migrations)
11. [Testing](#testing)
12. [Security](#security)
13. [Deployment](#deployment)
14. [Known limitations](#known-limitations)
15. [Project structure](#project-structure)

---

## What works today

This table separates what has been **executed and verified in this repository** from what
is **implemented but needs external credentials** to exercise.

| Area                                  | Status                   | Notes                                                                                                                                                                                                                                                           |
| ------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production build (`npm run build`)    | ✅ Verified              | All routes compile; no type errors.                                                                                                                                                                                                                             |
| Type checking (`npm run typecheck`)   | ✅ Verified              | TypeScript strict, 0 errors.                                                                                                                                                                                                                                    |
| Linting (`npm run lint`)              | ✅ Verified              | ESLint 9 flat config, 0 errors / 0 warnings.                                                                                                                                                                                                                    |
| Unit + integration tests (`npm test`) | ✅ Verified              | 96 tests across 10 files (including a rendered component and environment parsing).                                                                                                                                                                              |
| End-to-end tests (`npm run test:e2e`) | ✅ Verified              | 13 Playwright tests: public pages, privacy redirects, demo sign-in, the full account journey (sign-up, project CRUD, evidence upload, GitHub import, publishing, privacy change), archive/restore status preservation, PDF export and the social preview image. |
| Demo mode (no credentials)            | ✅ Verified              | Full app against an in-memory adapter, clearly labelled in the UI.                                                                                                                                                                                              |
| Authentication (Supabase)             | ⚠️ Needs configuration   | Code path complete; not exercised against a live project.                                                                                                                                                                                                       |
| Row Level Security policies           | ⚠️ Needs configuration   | Policies and helper functions are written and documented; they require a live Postgres to execute.                                                                                                                                                              |
| GitHub OAuth + repository import      | ⚠️ Needs configuration   | Real OAuth, encrypted token storage, rate-limit handling; demo mode uses clearly labelled sample repositories.                                                                                                                                                  |
| Evidence uploads                      | ✅ Verified in demo mode | Validated types/sizes, private storage abstraction, authorised download route.                                                                                                                                                                                  |
| Public portfolios + Explore           | ✅ Verified              | Visibility enforced in the data layer, not the UI.                                                                                                                                                                                                              |
| Resume builder + PDF export           | ✅ Verified (PDF bytes)  | PDF route returns a valid `%PDF` document; visual layout not browser-verified.                                                                                                                                                                                  |
| Portfolio analytics                   | ✅ Verified in demo mode | Only recorded events are shown; no seeded numbers.                                                                                                                                                                                                              |
| Deployment to Vercel + Supabase       | ⚠️ Not deployed          | No credentials were available and deployment was not authorised.                                                                                                                                                                                                |

---

## Two ways to run it

### 1. Demo mode (zero configuration)

If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are absent, Prooffolio
runs against a **fully functional in-memory adapter**:

- every screen, form, validation rule and authorization check works;
- the seeded demo workspace is reachable from the sign-in page;
- a warning banner appears everywhere data is shown;
- **data resets when the server restarts**, and nothing is shared between instances.

Demo mode exists so the product can be evaluated honestly without pretending an external
service is connected. It is not a production mode.

### 2. Supabase mode (persistent)

Add Supabase credentials and run the migrations. Authentication, data and evidence uploads
move to Postgres and Storage, and Row Level Security becomes the authority on access.

---

## Feature overview

### Marketing site

- `/` — hero, interface preview built from the real components (labelled sample data),
  feature highlights, how it works, demonstration portfolio, audience benefits, FAQ.
- `/features`, `/pricing`, `/about` — detailed, honest pages. Pricing is informational and
  states that no payment processor is connected.
- Every link resolves to a real route or a real external URL.

### Accounts

- Sign up, sign in, sign out, forgot password, password reset (Supabase recovery link).
- Email confirmation supported when enabled in Supabase.
- Demo mode offers a one-click sample workspace and local accounts, with no email delivery.

### Developer dashboard

- Real totals only: projects, published projects, evidence records, milestones, recorded
  portfolio and project views.
- Recent projects, recent activity, skills overview, delivery progress, publishing status
  and quick actions.
- Responsive sidebar on desktop and a proper mobile navigation sheet.

### Projects

- Create, edit, view, publish/unpublish, archive/restore and delete (with confirmation).
- Fields: name, short and long descriptions, category, status, repository and demo URLs,
  image URL, start/completion dates, challenges, solutions, lessons, future improvements,
  technologies, featured flag.
- Search, status filters, technology filter, sorting, empty and no-result states.
- Provenance is explicit: repository metadata is labelled **Retrieved from GitHub**;
  descriptions and reflections are labelled as user-entered.

### Project evidence

- Seven evidence types: screenshot, documentation, test report, release, demo, deployment,
  note.
- Attach a link or upload a file (PNG, JPEG, WebP, GIF, PDF, TXT, MD, CSV, JSON, ZIP; 10 MB
  maximum) with per-record visibility.
- Downloads go through `/api/evidence/[id]/file`, which re-checks ownership or public
  visibility on the server before streaming from private storage.
- Self-submitted evidence is labelled separately from GitHub-sourced information.

### Technical skills

- Catalogue grouped by category, with links to every project that uses each skill and an
  optional "last used" date the user supplies.
- Project technologies are linked through a normalised join table.
- **No proficiency scores and no "expert" labels** — the product shows project associations
  and evidence instead.

### Milestones and activity

- Milestones per project with status, due date, completion timestamp and optional evidence.
- Timeline and progress views.
- Activity feed built only from recorded events (project creation/updates, evidence,
  milestone completion, GitHub connection, publishing, resume edits), filterable by project
  and date range.

### Resume builder

- Contact details, professional summary, experience, projects, skills, education,
  certifications and achievements.
- Reorderable sections, three templates (classic, modern, compact), live preview and PDF
  export.
- Only user-provided content is rendered. Nothing is inferred or invented.

### Public portfolio and Explore

- `/u/[username]` with `generateMetadata`, Open Graph/Twitter metadata and a generated 1200×630 social card (`opengraph-image.tsx`, rendered server-side).
- Section-level visibility, per-project visibility, per-evidence visibility; contact email
  is opt-in.
- Private projects, private evidence, unpublished portfolios and archived projects are never
  returned by the public data methods.
- `/u/[username]/[slug]` project case studies.
- `/explore` searches published portfolios by name, username, technology or project, and
  filters by technology and category. Only published portfolios appear.

### Analytics

- Portfolio views, project views, unique visitors (rotating salted hash), top projects and
  referral hosts.
- No cookies, no stored IP addresses, no fingerprinting, 90-day default retention with a
  documented purge function.

---

## Screenshots

These are real browser renders of the running application against the demo adapter,
captured with `npm run screenshots` (no mock-ups). Sample content is labelled in the
interface.

### Landing page

![Prooffolio landing page with the headline "Your Work Deserves More Than a Resume" and a dashboard preview](docs/screenshots/home.png)

### Explore directory

![Explore page listing published portfolios](docs/screenshots/explore.png)

### Public portfolio

![A published developer portfolio with skills, projects and evidence](docs/screenshots/portfolio.png)

### Developer dashboard

![Dashboard with project, evidence, milestone and visit counts, plus recent projects and activity](docs/screenshots/dashboard.png)

### Resume builder

![Resume editor with a live preview and template controls](docs/screenshots/resume.png)

Regenerate them from a running dev server:

```bash
npm run dev
npm run screenshots      # writes docs/screenshots/*.png
```

---

## Architecture

```
Browser
  │  RSC payload + server actions
  ▼
Next.js App Router (server components, route handlers)
  │
  ├── requireUser() / getSessionUser()      ← server-side identity
  ├── Zod validation                        ← every mutation
  ├── Server actions / route handlers       ← authorization + revalidation
  │
  ▼
DataStore interface  (src/services/store/types.ts)
  ├── SupabaseStore  → cookie-bound client → Postgres RLS
  └── DemoStore      → in-memory adapter with the same ownership rules
```

Two rules shape the codebase:

1. **One storage contract.** `DataStore` is implemented twice. The demo adapter is not a UI
   mock — it applies the same ownership filters and visibility rules, which is why the test
   suite can prove privacy behaviour without a database.
2. **Authorization is server-side and central.** Every page, action and route resolves the
   user on the server and scopes queries by `user_id`. In Supabase mode, RLS enforces the
   same rule again in Postgres.

More detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Database

15 tables with UUID keys, foreign keys, check constraints, indexes and timestamps:
`profiles`, `portfolio_settings`, `projects`, `technologies`, `project_technologies`,
`evidence`, `milestones`, `education`, `experience`, `certifications`, `achievements`,
`resumes`, `github_connections`, `portfolio_analytics`, `activity_events`.

Row Level Security is enabled on all of them. Public reads require **all** of: the portfolio
is published, the row is explicitly public, and (for projects) the project is not archived.

### Rendering

- Marketing and auth pages: server components, mostly static.
- Dashboard: server components under a layout that calls `requireUser()`.
- Public portfolio: `force-dynamic`, `revalidate = 0`, server-side visibility checks.
- Client components exist only where interaction demands them: forms with pending/error
  state, dialogs, toasts, the resume editor, mobile navigation, theme toggle and the
  analytics beacon.

---

## Local installation

Requirements: **Node.js 20.9+** (developed on Node 24), npm 10+.

```bash
git clone https://github.com/lamansami7/Prooffolio.git
cd Prooffolio
npm install
cp .env.example .env.local     # optional: the app runs without credentials in demo mode
npm run dev
```

Open <http://localhost:3000>. To explore the dashboard, choose **Open the demo workspace** on
the sign-in page.

Available scripts:

| Script                            | Purpose                                                 |
| --------------------------------- | ------------------------------------------------------- |
| `npm run dev`                     | Start the development server.                           |
| `npm run build`                   | Production build.                                       |
| `npm start`                       | Serve the production build.                             |
| `npm run lint`                    | ESLint (flat config).                                   |
| `npm run typecheck`               | `tsc --noEmit`.                                         |
| `npm test`                        | Vitest unit + integration suite.                        |
| `npm run test:watch`              | Vitest in watch mode.                                   |
| `npm run test:e2e`                | Playwright end-to-end suite.                            |
| `npm run screenshots`             | Capture `docs/screenshots/*.png` from a running server. |
| `npm run format` / `format:check` | Prettier.                                               |

---

## Environment configuration

Copy `.env.example` to `.env.local`. Supabase mode requires `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_ANON_KEY`; also set `NEXT_PUBLIC_SITE_URL` so metadata and OAuth
redirects use your real origin.

| Variable                        | Required                                 | Purpose                                                                                                                      |
| ------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`          | Recommended                              | Canonical origin for metadata, OAuth redirects and absolute links. Falls back to `VERCEL_URL`, then `http://localhost:3000`. |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase mode                            | Project URL.                                                                                                                 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase mode                            | Public anon key (safe for the browser; RLS protects data).                                                                   |
| `SUPABASE_SERVICE_ROLE_KEY`     | Analytics in Supabase mode               | Server-only. Used to insert analytics events past RLS. Never shipped to the client.                                          |
| `GITHUB_CLIENT_ID`              | GitHub integration                       | OAuth App client id.                                                                                                         |
| `GITHUB_CLIENT_SECRET`          | GitHub integration                       | OAuth App client secret. Server-only.                                                                                        |
| `GITHUB_OAUTH_SCOPES`           | Optional                                 | Defaults to `read:user repo`. Narrow it if you only need public repositories.                                                |
| `AUTH_SECRET`                   | Production demo mode; recommended always | 32+ random characters. Signs demo session cookies and salts the analytics visitor hash.                                      |
| `TOKEN_ENCRYPTION_KEY`          | GitHub integration                       | 32-byte key (64 hex chars or base64). AES-256-GCM key for stored GitHub tokens.                                              |
| `ADAPTER`                       | Optional                                 | Force `demo` or `supabase`. Empty = auto-detect.                                                                             |
| `ANALYTICS_RETENTION_DAYS`      | Optional                                 | Display value for retention, default 90. Pair with the purge function.                                                       |

Generate secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Environment values are validated with Zod (`src/lib/env.ts`). Missing optional integrations
degrade into clearly labelled modes rather than crashing. Never commit `.env.local`.

---

## Supabase setup

1. Create a project at <https://supabase.com/dashboard>.
2. Copy **Project URL** and **anon public key** into `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Run the migrations (next section).
4. **Authentication → Providers → Email**: enable email/password. For local development you
   may disable "Confirm email"; for production keep it on and configure SMTP.
5. **Authentication → URL Configuration**: set Site URL to your origin and add
   `http://localhost:3000/auth/callback` plus your production callback to the redirect
   allow-list.
6. Storage: the storage migration creates a private `evidence` bucket with owner-scoped
   policies. No public bucket is required.
7. Optional: add `SUPABASE_SERVICE_ROLE_KEY` (server-only) to enable analytics writes.

A database trigger (`handle_new_user`) creates the profile, portfolio settings and default
resume for every new auth user.

---

## GitHub OAuth setup

1. Create an OAuth App at <https://github.com/settings/developers>.
2. **Homepage URL:** your site origin.
3. **Authorization callback URL:** `https://YOUR_ORIGIN/api/github/oauth/callback`
   (for local development: `http://localhost:3000/api/github/oauth/callback`).
4. Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.
5. Set `TOKEN_ENCRYPTION_KEY` (32 bytes). Without it the app refuses to store a token.
6. Requested scopes default to `read:user repo`. `repo` is what allows importing private
   repositories; use `read:user public_repo` if you only want public ones.

**What is implemented**

- Random, single-use OAuth state in an httpOnly cookie, compared in constant time.
- Code exchanged server-side; the client secret never reaches the browser.
- Access token encrypted with AES-256-GCM before storage.
- Repository listing, search-friendly metadata, import, refresh and disconnect.
- Explicit handling for revoked tokens (401), missing scopes (403), deleted repositories
  (404) and rate limits (403/429 with reset time).

**What is not verified**: a real OAuth round trip, because no GitHub credentials were
available. Demo mode exposes the same UI with sample repositories labelled
"Sample GitHub data — not a live connection".

---

## Database migrations

SQL lives in `supabase/migrations/` and is applied in filename order:

| File                                            | Contents                                                                                                                                                                         |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20260101000000_init.sql`                       | Extensions, tables, constraints, indexes, `updated_at` triggers, new-user trigger.                                                                                               |
| `20260101000100_rls.sql`                        | RLS enablement, SECURITY DEFINER visibility helpers, all policies.                                                                                                               |
| `20260101000200_storage.sql`                    | Private `evidence` bucket, size/MIME limits, owner-scoped object policies.                                                                                                       |
| `20260101000300_functions.sql`                  | Analytics retention function, composite ownership foreign keys.                                                                                                                  |
| `20260101000400_public_exposure.sql`            | Owner-only portfolio settings, a public settings view that hides `contact_email` unless the owner opted in, and the storage predicate that lets visitors stream public evidence. |
| `20260101000500_section_visibility.sql`         | One SECURITY DEFINER helper for section flags, used by the public milestone, education, experience, certification and achievement policies.                                      |
| `20260101000600_about_and_skill_visibility.sql` | About-section toggle, the recreated public settings view, and skills policies that respect `show_skills`.                                                                        |

With the Supabase CLI:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Without the CLI, paste each file into the Supabase SQL editor in order. The migrations are
written to be idempotent (`if not exists`, `drop policy if exists`).

**Verify RLS before trusting it.** Sign in as two different users and confirm that user B
cannot read user A's private rows. `docs/SECURITY.md` contains the exact queries to run in
the SQL editor.

Scheduling retention (optional, requires `pg_cron`):

```sql
select cron.schedule(
  'prooffolio-analytics-retention',
  '0 3 * * *',
  $$select public.purge_expired_analytics(90)$$
);
```

---

## Testing

```bash
npm test            # 96 unit, component and integration tests
npm run test:e2e    # Playwright (needs a browser)
```

**Unit and integration coverage**

- Validation schemas (projects, evidence, resume, education/experience ordering, URLs).
- `safeExternalUrl` rejects `javascript:`, `data:`, `vbscript:`, protocol-relative and
  malformed URLs.
- Slug generation, date formatting, byte formatting, truncation, percentages.
- Upload validation: MIME allow-list, extension match, size limit, SVG rejection, filename
  sanitisation.
- AES-256-GCM round trip, unique IVs, tamper detection.
- Rate limiter windows and bucket isolation.
- Demo adapter: ownership isolation, project lifecycle, archived/private visibility,
  evidence access rules, section-level privacy, skills, milestones, analytics aggregation,
  Explore filtering, dashboard counts.
- Demo authentication: registration side effects, scrypt hashing, duplicate emails, wrong
  passwords, cross-account rejection.
- Analytics route: same-origin enforcement, published-only recording, no IP stored,
  payload validation, rate limiting.

**End-to-end suite** (`tests/e2e/`) covers the public site, privacy redirects, the demo
workspace sign-in, a complete new-account journey (sign-up, project create/edit, evidence
upload, sample GitHub import, publish, unpublish, 404 check), archive/restore status
preservation, the PDF export and the social preview image. All 13 tests pass against the demo
adapter, so no Supabase or GitHub credentials are needed.

```bash
npx playwright install --with-deps chromium   # once per machine
npm run test:e2e
```

On a minimal Linux container without root, Chromium's system libraries can be extracted
locally instead of installed with `--with-deps`; point `LD_LIBRARY_PATH` at them and set
`FONTCONFIG_FILE` to a fontconfig file that includes a font directory. Without a font,
text lays out with zero height and Chromium can crash on some pages. That workaround was
used to verify this suite.

---

## Security

The short version:

- Server-side identity checks on every protected page, action and route handler.
- Row Level Security on every table, with SECURITY DEFINER helpers to avoid policy recursion.
- Zod validation on all mutations; typed errors never leak SQL or stack traces.
- GitHub tokens encrypted at rest; OAuth state validated in constant time.
- Uploads validated by MIME, extension and size; SVG excluded; downloads re-authorised.
- Private storage bucket; no public object URLs.
- Analytics stores no IP, no cookies, no user agent — only a rotating salted hash.
- CSRF: Server Actions plus explicit same-origin checks on JSON routes.
- Rate limiting on sign-in, sign-up, password reset, analytics and imports.

Detailed threat model, controls and residual risks: [`docs/SECURITY.md`](docs/SECURITY.md).

---

## Deployment

Target: **Vercel** (Next.js) + **Supabase** (Postgres, Auth, Storage).

1. Push the repository to GitHub.
2. Create the Supabase project and run the migrations.
3. Import the repository into Vercel.
4. Set the environment variables from the table above (`NEXT_PUBLIC_*`, service role, GitHub,
   `AUTH_SECRET`, `TOKEN_ENCRYPTION_KEY`).
5. Add the production callback URLs to Supabase and GitHub.
6. Deploy, then verify: sign-up, email confirmation, project CRUD, upload, publish, public
   page, PDF export, analytics recording.

A complete checklist is in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

**This repository has not been deployed.** No credentials were available and deployment was
not authorised.

---

## Known limitations

- **Demo mode is ephemeral.** In-memory data resets on restart and is per-instance.
- **Rate limiting is in-process.** Correct for a single instance; a multi-instance deployment
  should move it to Redis/Postgres.
- **Supabase and GitHub paths are unverified against live services** in this build.
- **RLS policies are unexecuted.** They are written and documented but need a live database
  to prove. Run the verification queries in `docs/SECURITY.md`.
- **Analytics needs the service-role key** in Supabase mode; without it, events are not
  recorded and the dashboard explains why.
- **One resume per criterion.** The schema supports multiple resumes with a partial unique
  index on the default, but the UI manages the default resume only.
- **No account deletion UI.** Data is removed by deleting the auth user (cascades) and the
  storage objects under that user's prefix.
- **Disconnecting GitHub deletes the encrypted token from Prooffolio, but the OAuth grant
  remains on GitHub** until the user revokes the app in GitHub settings. Prooffolio does
  not call GitHub's revocation endpoint.
- **PDF templates are text-first.** They are ATS-friendly but deliberately simple; no columns,
  icons or graphics in the PDF.
- **Fonts** use the platform UI stack rather than a webfont, so builds never depend on a font
  CDN. A container running the app or the e2e suite still needs at least one installed font.

---

## Project structure

```
src/
├── app/
│   ├── (marketing)/         Public marketing pages
│   ├── (auth)/              Sign in, sign up, password reset
│   ├── auth/callback/       Supabase PKCE callback
│   ├── dashboard/           Protected workspace
│   ├── explore/             Published portfolio directory
│   ├── u/[username]/        Public portfolio + project pages
│   ├── api/                 GitHub OAuth, analytics, evidence files, resume PDF
│   └── actions/             Server actions (auth, projects, evidence, skills, …)
├── components/
│   ├── ui/                  Design-system primitives
│   ├── dashboard/           Shell, sidebar, top bar
│   ├── projects/ evidence/ milestones/ portfolio/ resume/ settings/ …
├── lib/
│   ├── auth/                Session, guards, demo credentials, profile bootstrap
│   ├── github/              REST client, OAuth, token encryption, sample repositories
│   ├── resume/              Document model, builder, PDF renderer
│   ├── supabase/            Browser, server, admin and middleware clients
│   ├── validation/          Zod schemas
│   └── env.ts utils.ts errors.ts …
├── services/store/          DataStore contract + Supabase and demo adapters
└── proxy.ts                 Supabase session refresh (Next 16 proxy convention)
supabase/migrations/         Schema, RLS, storage, functions
tests/                       unit/ integration/ e2e/
docs/                        ARCHITECTURE, SECURITY, DEPLOYMENT
```

---

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Security reports: see
[`docs/SECURITY.md`](docs/SECURITY.md).

## Licence

MIT — see [`LICENSE`](LICENSE).
