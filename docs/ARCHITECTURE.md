# Architecture

This document explains how Prooffolio is put together, why it is put together that way,
and where to extend it.

---

## 1. Goals and constraints

| Goal                                             | Consequence in the code                                                       |
| ------------------------------------------------ | ----------------------------------------------------------------------------- |
| Working software without third-party credentials | A second, fully functional data adapter (demo) behind the same contract.      |
| Authorization that does not depend on the UI     | Every protected page, action and route re-resolves the user on the server.    |
| Defence in depth                                 | Application-level ownership filters **and** Postgres Row Level Security.      |
| Honest data                                      | Aggregations read only stored rows; no seeded analytics, no fabricated users. |
| One spelling of the domain                       | TypeScript field names mirror SQL column names exactly. No mapping layer.     |
| Replaceable persistence                          | `DataStore` is an interface; Supabase and in-memory adapters implement it.    |

---

## 2. High-level view

```
┌─────────────────────────────────────────────────────────────────────┐
│ Browser                                                             │
│  · RSC payloads                      · Server Action POST requests  │
│  · Progressive-enhancement forms     · /api/* fetch calls           │
└───────────────┬─────────────────────────────────────────────────────┘
                │
┌───────────────▼─────────────────────────────────────────────────────┐
│ Next.js 16 App Router (Node runtime)                                │
│                                                                     │
│  proxy.ts ────── refreshes the Supabase auth cookies                │
│                                                                     │
│  app/(marketing)  app/(auth)  app/dashboard  app/u  app/explore     │
│  app/api/*        app/actions/*                                     │
│         │                │                                          │
│         │                ├─ Zod validation                          │
│         │                ├─ requireUserAction()                     │
│         │                ├─ DataStore mutation                      │
│         │                └─ revalidatePath + activity log            │
│         │                                                           │
│         └─ getSessionUser() / requireUser()                         │
│                                                                     │
│  services/store/index.ts  ── getDataStore()                         │
└───────────────┬─────────────────────────────────────────────────────┘
                │
      ┌─────────┴──────────┐
      ▼                    ▼
┌───────────────┐   ┌─────────────────────────────────────────────────┐
│ DemoStore     │   │ SupabaseStore                                   │
│ in-memory     │   │ cookie-bound client → Postgres + RLS            │
│ globalThis    │   │ service-role client only for analytics ingestion │
└───────────────┘   └─────────────────────────────────────────────────┘
```

---

## 3. Request lifecycle

**A dashboard page**

1. `app/dashboard/layout.tsx` calls `requireUser()`; without a session it redirects to
   `/login` before any child renders.
2. `ensureProfile()` guarantees a profile row exists (belt and braces around the database
   trigger) and returns the user-scoped store.
3. The page loads its data through store methods that always take `userId`.
4. Child components receive plain data; only interactive islands are client components.

**A mutation (server action)**

1. `authed()` resolves the signed-in user and the adapter in one call.
2. `FormData` is parsed with small helpers (`str`, `checkbox`, `list`), then validated with a
   Zod schema.
3. The store method re-checks ownership, performs the write, and throws a typed
   `NotFoundError` for foreign or missing rows.
4. `revalidatePath` refreshes the affected routes and any public portfolio URL.
5. Activity is recorded (failure is swallowed: it is a convenience log, not the source of
   truth).
6. The action returns an `ActionState` (`success | error` + message + field errors) or
   redirects. `ActionForm` turns that into a toast and an inline live-region alert.

**A public page**

1. `app/u/[username]/page.tsx` calls `store.getPublicPortfolio(username)`.
2. That method returns `null` unless settings are published, then filters projects by
   `is_public`, status and archive state, evidence by visibility, and sections by settings.
3. `notFound()` renders the 404 page. No partial data leaks through a "preview" path.
4. `ViewTracker` fires one same-origin `POST /api/analytics`, which independently re-resolves
   the portfolio before recording anything.

---

## 4. The DataStore contract

`src/services/store/types.ts` defines ~50 methods grouped by entity. Two invariants hold for
every implementation:

1. **Every user-scoped method takes `userId` and filters on it.** There is no
   "get by id" without an owner argument for private data.
2. **Visibility is computed from the data, not supplied by the caller.** Public reads
   (`getPublicPortfolio`, `getPublicProject`, `searchPublicPortfolios`,
   `getEvidenceForAccess`) evaluate publishing, visibility and archive state themselves.

`DemoStore` implements the contract over arrays with the same `assertOwned` checks. That is
why the test suite can prove privacy behaviour without a database, and why switching
adapters does not change UI behaviour.

`SupabaseStore` runs every query through the request-scoped, cookie-bound client, so
Postgres evaluates RLS as the signed-in user. Writes add `.eq("user_id", userId)` as a second
guard. It decorates project lists in batched queries (projects, technology links, evidence
counts, milestone counts) rather than N+1 per project.

### Why snake_case everywhere

The TypeScript domain types use the SQL column names. This removes a mapping layer, removes a
class of "forgot to map `shortDescription` to `short_description`" bugs, and keeps the
migrations readable alongside the types. The cost is non-idiomatic TypeScript property names;
the benefit is one source of truth.

---

## 5. Authentication and session

| Mode     | Identity source                                                 | Session storage                             |
| -------- | --------------------------------------------------------------- | ------------------------------------------- |
| Supabase | `client.auth.getUser()` — always validated with the auth server | Supabase cookies managed by `@supabase/ssr` |
| Demo     | HMAC-SHA256-signed cookie, verified with `timingSafeEqual`      | `pf_session` httpOnly cookie                |

- `proxy.ts` (Next 16's replacement for `middleware.ts`) refreshes the Supabase session on
  navigation because Server Components cannot write cookies. It makes no authorization
  decisions of its own.
- `requireUser()` redirects; `requireUserAction()` throws `UnauthorizedError`. Pages use the
  former, actions the latter.
- Demo passwords are hashed with `scrypt` before being held in memory; the seeded demo
  password is published deliberately because the account is sample content.
- Demo mode refuses to sign cookies in production without `AUTH_SECRET`.

---

## 6. Authorization matrix

| Entity                                                         | Owner      | Anonymous                                                                | Notes                                                                                                                |
| -------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `profiles`                                                     | read/write | read if portfolio published                                              | Email lives in `auth.users`, never in `profiles`.                                                                    |
| `portfolio_settings`                                           | read/write | read through `public_portfolio_settings` only                            | The table is owner-only because it holds `contact_email`; the view returns a null email unless `show_email` is true. |
| `projects`                                                     | read/write | read if public + not archived + portfolio published                      |                                                                                                                      |
| `technologies`                                                 | read/write | read if public + published                                               |                                                                                                                      |
| `project_technologies`                                         | read/write | read if project public                                                   |                                                                                                                      |
| `evidence`                                                     | read/write | read if `visibility='public'` + project public + published               | Files are streamed through an authorised route.                                                                      |
| `milestones`                                                   | read/write | read if project public + `portfolio_section_enabled(owner,'milestones')` | The helper is SECURITY DEFINER so an anonymous policy can read the owner-only settings row.                          |
| `education` / `experience` / `certifications` / `achievements` | read/write | read if row public + section enabled                                     |                                                                                                                      |
| `resumes`                                                      | read/write | never                                                                    | Contact details are not published through the resume.                                                                |
| `github_connections`                                           | read/write | never                                                                    | Token ciphertext is never selected into a client.                                                                    |
| `portfolio_analytics`                                          | read       | never                                                                    | Insert is service-role only, after a published check.                                                                |
| `activity_events`                                              | read/write | never                                                                    |                                                                                                                      |

RLS enforces the same matrix. Visibility helpers are `SECURITY DEFINER` with a pinned
`search_path`, which prevents policy recursion when one table's policy asks about another.
`public_portfolio_settings` (a definer view over published rows) is the only public path to
settings, and `portfolio_section_enabled(owner, section)` is the only public path to section
flags. Both gate `contact_email`/section visibility without granting the caller table access.

---

## 7. Database design

```
auth.users 1──1 profiles
            1──1 portfolio_settings
            1──1 github_connections
            1──* projects ──* technologies        (via project_technologies)
                        ├──* evidence
                        └──* milestones ──0..1 evidence
            1──* education | experience | certifications | achievements
            1──* resumes  (partial unique index: one default)
            1──* portfolio_analytics  (owner_id)
            1──* activity_events
```

Design decisions:

- **UUID primary keys** everywhere (`gen_random_uuid()`).
- **Composite ownership foreign keys** on `evidence` and `milestones`
  (`(project_id, user_id) → projects(id, user_id)`), so a cross-tenant link is impossible even
  if application code has a bug.
- **Check constraints** cover enums (status, evidence type, visibility), URL schemes, date
  ordering, username shape and length limits. The database refuses nonsense even if a future
  client forgets to validate.
- **`updated_at` triggers** so a client cannot claim a modification time.
- **Partial indexes** for the default resume and for public projects.
- **`handle_new_user`** creates profile, settings and resume atomically on sign-up, deriving
  a unique username from the email local part.

---

## 8. Evidence storage pipeline

```
FormData(file) → validateUpload()
                 · MIME allow-list (no SVG)
                 · extension match
                 · ≤ 10 MB, non-empty
        │
        ▼
store.saveFile(userId, …) → `<user_id>/<uuid>.<ext>`
        │                    Supabase: private `evidence` bucket
        │                    Demo: process memory
        ▼
store.createEvidence(..., file_path, file_name, mime, size)
        │
        ▼
GET /api/evidence/[id]/file
  1. getSessionUser() (optional)
  2. getEvidenceForAccess(id, viewerId)
     · owner → allow
     · public + project public + portfolio published → allow
     · otherwise 404
  3. readFile(evidence.user_id, path)
  4. Stream with nosniff, sandbox CSP, and attachment disposition for non-inline types
```

No bucket is public. Deleting evidence or a project removes the stored objects.

---

## 9. GitHub integration

```
GET /api/github/oauth/start
  ├─ require session
  ├─ random 32-byte state → httpOnly cookie (10 min)
  └─ redirect to github.com/login/oauth/authorize (scopes from env)

GET /api/github/oauth/callback
  ├─ require session
  ├─ consumeOAuthState(): constant-time compare, cookie deleted first
  ├─ exchange code server-side (client secret never leaves the server)
  ├─ fetchGitHubUser(token)
  ├─ encryptToken(token)  → AES-256-GCM, `v1.iv.tag.ciphertext`
  └─ upsert github_connections → redirect with a short status code
```

Error taxonomy in `src/lib/github/client.ts`: `unauthorized` (revoked), `rate_limited` (with
reset time), `not_found` (deleted or inaccessible), `forbidden` (missing scope), `network`.
Each maps to a user-facing message and an appropriate HTTP status.

Imported projects store `source='github'` and a `github_meta` JSON snapshot. The UI labels
that metadata as external and never claims independent verification. Demo mode uses
`src/lib/github/mock.ts` and labels it "Sample GitHub data".

---

## 10. Analytics pipeline

```
ViewTracker (client)
  · one request per path per tab session (sessionStorage guard)
  · credentials: 'omit'
        │
        ▼
POST /api/analytics
  · same-origin check
  · 90 requests/minute/IP
  · Zod validation (username, slug, path)
  · re-resolve portfolio/project through the public store methods
  · visitor hash = SHA-256(ip | ua | UTC day | secret)[0..32]
        │
        ▼
portfolio_analytics (service role in Supabase mode)
        │
        ▼
GET /dashboard/analytics → aggregate in the adapter, render real counts
```

Because the store is asked for the _public_ portfolio, a forged request cannot attach events
to private content. Because the hash includes the day and a server secret, it cannot be
reversed or correlated across days.

---

## 11. Resume and PDF pipeline

```
dashboard/resume/page.tsx
  ├─ load resume + education + experience + certifications + achievements + projects + skills
  ├─ toResumeDraft()  → ResumeDraft (editable shape)
  └─ ResumeBuilder (client)
        ├─ controlled fields → live HTML preview (ResumePreview)
        ├─ section reordering (SectionOrder)
        └─ useActionState(updateResumeAction)

GET /api/resume/pdf?template=…
  ├─ require session → 401
  ├─ validate template
  ├─ loadResumeDocument(userId) → ResumeDocument
  ├─ renderToBuffer(<ResumePdf …/>)   @react-pdf/renderer, nodejs runtime
  └─ application/pdf, attachment, no-store
```

`src/lib/resume/types.ts` is pure and shared by the HTML preview and the PDF, so both render
the same content in the same order. Empty sections are omitted from the PDF rather than
rendered as placeholders.

---

## 12. Design system

`src/app/globals.css` defines semantic CSS variables for a dark-first theme, with a `.light`
override. Tailwind 4 maps them through `@theme inline`, so components use `bg-surface`,
`text-fg-muted`, `border-border`, `bg-accent-strong` and never hard-code a palette.

- Radii, shadows and typography scale are tokens.
- Status is always icon **and** label, never colour alone.
- Focus uses a global `:focus-visible` outline plus component-level rings.
- `prefers-reduced-motion` disables transitions and animations.
- Print styles isolate the resume sheet.

Primitives live in `src/components/ui/`: button, badge, field/input/textarea/select/checkbox,
card/panel, alert, empty state, skeleton, stat card, progress, avatar, page header, link tabs,
section heading, logo, mobile nav, theme toggle, toast, action form, action button, confirm
dialog, copy button, flash message.

---

## 13. Errors, revalidation and states

- **Typed errors** (`src/lib/errors.ts`) map to HTTP statuses and safe messages. PostgreSQL
  error codes are translated in the Supabase adapter; raw SQL never reaches the browser.
- **Route boundaries**: `app/error.tsx` (client boundary with digest reference),
  `app/not-found.tsx`, `dashboard/loading.tsx`, `explore/loading.tsx`, plus per-route empty states.
- **Revalidation** is explicit per mutation. Public portfolio and `/explore` are revalidated
  only when the change can affect them.
- **Optimistic UI is avoided** for authorization-sensitive actions: the server result decides.

---

## 14. Trade-offs and extension points

| Decision                   | Trade-off                         | How to change it                                               |
| -------------------------- | --------------------------------- | -------------------------------------------------------------- |
| Two adapters               | More code to maintain             | Implement `DataStore` for another database.                    |
| Snake_case domain fields   | Non-idiomatic TS                  | Introduce a mapper and keep types separate.                    |
| In-process rate limiter    | Per-instance only                 | Swap `src/lib/rate-limit.ts` for Redis/Upstash.                |
| In-memory demo DB          | Not durable                       | Point demo mode at SQLite/Postgres if persistence is needed.   |
| Single default resume      | No variants UI                    | The schema already supports multiple; add a resume list.       |
| Server-rendered charts     | No zoom/tooltips                  | Add a chart library behind a client component.                 |
| Evidence in private bucket | Every view is a server round trip | Add short-lived signed URLs with the same authorization check. |

Obvious next steps: account deletion flow, email notifications, multiple resumes, richer
analytics sampling, and a queued GitHub metadata refresh job.
