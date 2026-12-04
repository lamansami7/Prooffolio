# Security

Prooffolio stores personal career data, uploaded documents and third-party access tokens.
Security is treated as a product requirement, not a checklist item.

---

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Send a private report to the maintainer listed on the repository profile, including:

- a description of the issue and the affected route/file;
- reproduction steps, ideally against a local instance in demo mode;
- the impact you believe it has;
- any suggested fix.

You will get an acknowledgement, and credit in the fix commit if you want it. Please give
reasonable time to release a fix before public disclosure.

---

## Scope and assets

| Asset                                               | Why it matters                                                 |
| --------------------------------------------------- | -------------------------------------------------------------- |
| Private projects, evidence, milestones, resume data | Career and personal information.                               |
| Contact details (email, phone, location)            | Personal data; published only by explicit opt-in.              |
| GitHub access tokens                                | Grant repository access; must never reach the browser or logs. |
| `SUPABASE_SERVICE_ROLE_KEY`                         | Bypasses Row Level Security. Server-only.                      |
| `TOKEN_ENCRYPTION_KEY`, `AUTH_SECRET`               | Protect stored tokens and sessions.                            |
| Analytics records                                   | Behavioural data; must stay minimal and non-identifying.       |
| Uploaded files                                      | May contain private material or malicious content.             |

### Actors considered

| Actor                         | Goal                                   | Primary controls                                                               |
| ----------------------------- | -------------------------------------- | ------------------------------------------------------------------------------ |
| Unauthenticated visitor       | Read private data                      | Server-side visibility checks, RLS public policies                             |
| Authenticated user (tenant A) | Read/modify tenant B's data            | `user_id` scoping, RLS, composite ownership FKs, IDOR tests                    |
| Malicious visitor             | Forge analytics, spam endpoints        | Published-only resolution, same-origin check, rate limiting                    |
| Malicious uploader            | Stored XSS, path traversal, huge files | MIME/extension allow-list, SVG ban, size caps, private bucket, sanitised names |
| Attacker with a stolen token  | Use GitHub access                      | Encryption at rest, short-lived OAuth state, revocable connection              |
| Insider/misconfig             | Leak secrets                           | Server-only modules, env validation, no secrets in client bundles              |

---

## Controls

### 1. Authentication

- **Supabase mode** validates the session with the auth server on every request
  (`auth.getUser()`), not by trusting a cookie payload. Sessions are refreshed in middleware
  because Server Components cannot write cookies.
- **Demo mode** signs a compact cookie with HMAC-SHA256 and verifies it with
  `timingSafeEqual`; the token has a 30-day expiry and is `httpOnly`, `SameSite=Lax`, and
  `Secure` in production.
- Demo passwords are hashed with `scrypt` and compared in constant time. A missing account
  still runs a hash comparison so timing does not reveal account existence.
- Sign-in, sign-up and password reset are rate limited (see §9).
- Password reset responses are identical whether or not the address exists.
- Production demo mode refuses to issue sessions without `AUTH_SECRET`.

### 2. Authorization (including IDOR)

- Every protected page calls `requireUser()`; every mutation calls `authed()`, which resolves
  the session on the server and returns a store bound to that user.
- Every store method that touches private data requires a `userId` and filters on it. There is
  no private "get by id" without ownership.
- Postgres Row Level Security is enabled on **all 15 tables**. Public read policies require
  the portfolio to be published **and** the row to be explicitly public. Archived projects are
  excluded in both the adapter and the policy.
- `portfolio_settings` is owner-only because it stores the contact email. Anonymous reads go
  through `public_portfolio_settings`, a definer view that returns `contact_email = null`
  unless `show_email` is true. Section flags are read through
  `portfolio_section_enabled(owner, section)`, also `SECURITY DEFINER` with a pinned
  `search_path`; without it, public policies could not see settings rows at all.
- Public evidence files are readable through the private bucket only when a SECURITY DEFINER
  predicate confirms the evidence is public, its project is public and unarchived, and the
  portfolio is published. The route re-checks the same conditions before streaming.
- `evidence` and `milestones` use composite foreign keys
  `(project_id, user_id) → projects(id, user_id)`, so a cross-tenant link cannot exist even if
  application code regresses.
- Public pages re-resolve data through `getPublicPortfolio`/`getPublicProject`; a visitor
  cannot request a private slug and receive partial data.
- File downloads re-check access in the route handler (`getEvidenceForAccess`), returning 404
  for both "missing" and "not allowed" so existence is not confirmed.

### 3. Input validation

- Zod schemas validate every mutation: identifiers (UUID), enums, lengths, date ordering, and
  URL scheme.
- URL fields must be `http` or `https`; `javascript:`, `data:`, `vbscript:` and malformed
  values are rejected at validation time **and** at render time by `safeExternalUrl`.
- Database `CHECK` constraints mirror the important invariants, so a future client cannot
  bypass them.
- File uploads are validated separately (see §6).

### 4. Output handling and XSS

- React escapes all rendered text; there is no `dangerouslySetInnerHTML` in the codebase.
- User-supplied links pass through `safeExternalUrl`; external links use
  `rel="noreferrer noopener"`.
- Uploaded SVG is rejected because it can carry script and would be served from our origin.
- Evidence downloads are served with `X-Content-Type-Options: nosniff`, a restrictive
  `Content-Security-Policy: sandbox; default-src 'none'`, and `Content-Disposition:
attachment` for non-image, non-PDF types.
- Avatar images are rendered with `referrerPolicy="no-referrer"`.
- **Known gap:** no site-wide Content-Security-Policy header is set (Next.js inline bootstrap
  scripts make one non-trivial). See [Residual risks](#residual-risks).

### 5. CSRF

- Mutations use Server Actions, which Next.js protects with origin/host checks.
- JSON route handlers (`/api/analytics`) perform an explicit same-origin comparison of the
  `Origin` header against the request `Host`, including the port.
- Analytics requests are sent with `credentials: 'omit'`; no session cookie is involved.

### 6. File uploads

- Allow-list: PNG, JPEG, WebP, GIF, PDF, TXT, MD, CSV, JSON, ZIP. SVG is excluded.
- Extension must be in the allow-list as well as the MIME type.
- Maximum 10 MB, enforced in the action, the adapter and the storage bucket configuration.
- Files are stored under `<user_id>/<uuid>.<ext>` in a **private** bucket. Storage policies
  require the first path segment to equal `auth.uid()`.
- Display names are stripped of directories and control characters.
- Deleting evidence or a project removes the stored object.

### 7. GitHub OAuth and token handling

- A random 32-byte `state` is stored in an `httpOnly`, `SameSite=Lax` cookie with a 10-minute
  lifetime, compared in constant time, and deleted before the code exchange.
- The client secret is used only in a server-side POST to GitHub.
- Access tokens are encrypted with AES-256-GCM (`v1.iv.tag.ciphertext`, random 12-byte IV per
  encryption) before storage. Decryption failures are treated as a revoked token.
- Tokens are never sent to the browser, never logged, and never rendered. The settings UI shows
  only login, scopes and timestamps.
- Scopes default to `read:user repo` and are configurable to the narrower
  `read:user public_repo`.
- Disconnect deletes the stored connection.
- Revoked tokens (401), missing scopes (403), deleted repositories (404) and rate limits are
  handled explicitly with safe messages.

### 8. Secrets and environment

- `src/lib/env.ts` validates configuration with Zod and exposes a browser-safe subset only.
- `SUPABASE_SERVICE_ROLE_KEY` and `TOKEN_ENCRYPTION_KEY` live in modules guarded by
  `server-only`, so importing them from a client component is a build error.
- `.env*` files are git-ignored; `.env.example` contains placeholders only.
- Errors from the database are translated to typed application errors; raw SQL messages are
  not returned to clients.
- No request bodies, passwords or tokens are logged.

### 9. Rate limiting

| Bucket         | Limit              |
| -------------- | ------------------ |
| Sign in        | 10 / minute / IP   |
| Sign up        | 6 / minute / IP    |
| Password reset | 5 / minute / IP    |
| Analytics      | 90 / minute / IP   |
| GitHub import  | 20 / minute / user |
| GitHub refresh | 60 / minute / user |

Implemented in `src/lib/rate-limit.ts`. It is an in-process sliding window: correct for a
single instance, insufficient for horizontally scaled deployments. Replace it with a shared
store before scaling out.

### 10. Error handling and logging

- `AppError` subclasses carry a safe message and an HTTP status. `errorMessage()` never
  returns internals in production.
- The client error boundary logs only the Next.js digest, which correlates with server logs
  without exposing details in the browser console.
- Route handlers return `{ error: "safe message" }`, never stack traces.

### 11. HTTP headers

Set in `next.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`,
`Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy`, and
`X-DNS-Prefetch-Control`. `poweredByHeader` is disabled.

### 12. SQL injection

- All database access goes through the Supabase client, which parameterises queries.
- No user string is interpolated into SQL. The only `or()` filter builds an escaped `ilike`
  pattern after stripping `%`, `,` and parentheses.
- RLS functions are `SECURITY DEFINER` with `set search_path = public` to prevent search-path
  hijacking.

### 13. Dependencies

- Versions are pinned in `package.json` with a committed lockfile.
- The dependency surface is deliberately small; `react-hook-form` was not needed and is absent.
- `npm audit` should be run as part of dependency maintenance.

---

## Privacy and analytics

### What is stored

| Field           | Purpose                                      |
| --------------- | -------------------------------------------- | ---------- | ------- | --------------- |
| `owner_id`      | Whose portfolio was viewed.                  |
| `event_type`    | `portfolio_view` or `project_view`.          |
| `project_id`    | Which project was viewed (nullable).         |
| `path`          | The public path that was viewed.             |
| `referrer_host` | Hostname only, never the full referring URL. |
| `visitor_hash`  | 32-hex-character SHA-256 of `IP              | user agent | UTC day | server secret`. |
| `created_at`    | When the view happened.                      |

### What is never stored

- Raw IP addresses.
- Cookies, local identifiers or cross-site identifiers.
- Full user-agent strings.
- Full referrer URLs (query strings can contain personal data).
- Any profile, email or account link to the visitor.

### Retention

- Raw rows are intended to be deleted after **90 days** by default
  (`ANALYTICS_RETENTION_DAYS`).
- `public.purge_expired_analytics(days)` performs the deletion. Schedule it with `pg_cron`;
  the migration intentionally does not schedule anything on its own.
- The dashboard shows the retention window next to the numbers.

### Deletion

- Deleting an auth user cascades to profiles, settings, projects (and therefore evidence and
  milestones), resume entities, connections, analytics and activity.
- Storage objects are not covered by the database cascade: delete them under the user's
  `<user_id>/` prefix when removing an account.
- The UI does not yet expose account deletion; it must be performed through the Supabase
  dashboard or an admin path.

---

## Configuration required for each protection

| Protection                         | Requirement                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| Real authentication and RLS        | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, migrations applied |
| Analytics writes                   | `SUPABASE_SERVICE_ROLE_KEY` (server-only)                                       |
| Signed demo sessions in production | `AUTH_SECRET` (32+ chars)                                                       |
| GitHub connection                  | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY`              |
| Correct redirect/callback URLs     | `NEXT_PUBLIC_SITE_URL` matching the deployed origin                             |

If a protection's configuration is missing, the corresponding feature is disabled and
explained in the UI. It is never replaced by a fake success.

---

## Verification checklist

### Automated

```bash
npm test          # includes denial-path tests for ownership, visibility and analytics
npm run lint
npm run typecheck
```

The demo-adapter suite proves: cross-user reads and writes fail; private projects and evidence
are absent from public results; private portfolios are unreachable; unpublished portfolios are
not in Explore; `show_skills` / `show_milestones` hide sections and technology pills; analytics
rejects cross-origin and unpublished targets and stores no IP.

The RLS policies are the production enforcement of the same rules, including `show_about`,
`show_skills` and the section helper. They have been reviewed but **not executed** in this
environment — there is no database. Run the checklist below against a real project before
relying on them.

### Row Level Security (live project)

The SQL editor runs as a privileged role and bypasses RLS. Use a client connection, or assume
a role explicitly.

This snippet is transaction-scoped: `set local role` and the `true` third argument to
`set_config` last only until the current transaction ends. Run the whole block inside one
transaction (`begin;` … `rollback;`), or issue each role switch and its queries in the same
transaction. Otherwise the statements execute as the privileged SQL-editor role and the counts
prove nothing.

```sql
-- Become authenticated user A
select set_config('request.jwt.claims',
  json_build_object('sub', '<USER_A_UUID>', 'role', 'authenticated')::text, true);
set local role authenticated;

select count(*) from projects;          -- only A's rows
select count(*) from resumes;            -- only A's resume

-- Become anonymous
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;

select username from profiles;           -- only published portfolios
select name from projects;               -- only public, non-archived projects of published portfolios
select title from evidence;              -- only public evidence on public projects
select * from resumes;                   -- must return zero rows
select * from github_connections;        -- must return zero rows
select * from portfolio_settings;        -- must return zero rows (owner-only)
select * from public_portfolio_settings; -- published rows, email null unless opted in
select count(*) from milestones;         -- only when the owner enabled milestones
select count(*) from education;          -- only public rows when the section is enabled
select count(*) from technologies;       -- zero when the owner disabled show_skills
select count(*) from project_technologies; -- same; no skill links leak either
select public.evidence_object_is_public('<owner-uuid>/<file>.png'); -- true only for public evidence
```

Two-account UI test: create an account, add a private project, copy its URL, sign in as a
second account, and confirm both the dashboard URL and the public URL resolve to 404.

### Manual checks

- [ ] Sign out then open `/dashboard` → redirected to `/login`.
- [ ] Publish a portfolio with one private project → the project is absent from `/u/username`.
- [ ] Upload a PDF as private evidence → `/api/evidence/<id>/file` returns 404 when signed out.
- [ ] Upload an SVG → rejected with a clear message.
- [ ] Attempt `?next=https://evil.example.com` on `/auth/callback` → not redirected off-site.
- [ ] Disconnect GitHub → the row is gone and imports fail with a reconnect message.
- [ ] Search `/explore` for an unpublished username → no result.

---

## Residual risks

| Risk                                                      | Status / mitigation                                                                                                                                             |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No site-wide CSP                                          | Recommended next step; evidence downloads already use a sandbox CSP.                                                                                            |
| In-process rate limiter                                   | Move to Redis/Postgres for multi-instance deployments.                                                                                                          |
| Demo mode is not a security boundary                      | It is local sample data and documented as ephemeral. Do not expose it as production with real data.                                                             |
| No 2FA                                                    | Supabase supports MFA; not enabled in this app yet.                                                                                                             |
| Analytics can be inflated by one visitor clearing storage | Deduplication is per tab session; counts are indicative, and the UI says so.                                                                                    |
| Owner visits count towards their own numbers              | Documented; self-exclusion is a possible improvement.                                                                                                           |
| GitHub grant is not revoked server-side                   | Disconnect deletes the encrypted token locally; the OAuth grant stays on GitHub until the user revokes the app there.                                           |
| No immutable audit log                                    | Activity is a convenience log and can be changed by a database administrator.                                                                                   |
| Email enumeration on sign-up                              | Supabase returns an error for an existing address; this is a platform behaviour.                                                                                |
| Browser verification depends on host libraries            | The Playwright suite passes here only after supplying Chromium's shared libraries and a font locally; a fresh container needs `playwright install --with-deps`. |
