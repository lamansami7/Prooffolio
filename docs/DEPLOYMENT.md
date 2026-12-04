# Deployment

Target platform: **Vercel** (Next.js) with **Supabase** (Postgres, Auth, Storage).

> **Status:** this application has **not** been deployed. No Supabase or GitHub credentials
> were available in the build environment, and deployment was not authorised. Everything below
> is the exact procedure, written to be executed by you.

---

## 0. Prerequisites

- Node.js 20.9+ and npm
- A Supabase project (free tier is enough to evaluate)
- A GitHub OAuth App
- A Vercel account connected to the repository
- Your production origin, e.g. `https://prooffolio.example.com`

---

## 1. Supabase project

1. Create a project at <https://supabase.com/dashboard>. Choose a region close to your users.
2. **Project Settings → API**: copy the Project URL and the `anon` public key.
3. **Authentication → Sign In / Providers → Email**: enable email/password.
   - For a quick staging test you can turn off "Confirm email". For production, keep it on.
4. **Authentication → Emails / SMTP**: configure a sending domain so confirmation and reset
   emails actually arrive. The default sender is rate limited and unsuitable for production.
5. **Authentication → URL Configuration**
   - Site URL: `https://YOUR_ORIGIN`
   - Redirect URLs: `https://YOUR_ORIGIN/auth/callback` and
     `http://localhost:3000/auth/callback` for local work.
6. **Project Settings → API → service_role key**: copy it for server-side analytics. Treat it
   as a root credential.

---

## 2. Apply the database migrations

Migrations are in `supabase/migrations/` and must be applied in filename order.

### With the Supabase CLI (recommended)

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

### With the SQL editor

Open each file, paste it in full, and run it in this order:

1. `20260101000000_init.sql`
2. `20260101000100_rls.sql`
3. `20260101000200_storage.sql`
4. `20260101000300_functions.sql`
5. `20260101000400_public_exposure.sql`
6. `20260101000500_section_visibility.sql`
7. `20260101000600_about_and_skill_visibility.sql`

All seven are written to be idempotent. Steps 5–7 are required: without them the
public settings view and the section-visibility helper do not exist, and every public
portfolio page fails in Supabase mode.

### Verify the result

```sql
-- 15 tables, all with RLS enabled
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- Policies exist
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- Private bucket
select id, public, file_size_limit from storage.buckets where id = 'evidence';

-- New-user trigger
select tgname from pg_trigger where tgname = 'on_auth_user_created';

-- Public settings view and the section helper (migrations 004 and 005)
select table_name from information_schema.views
where table_schema = 'public' and table_name = 'public_portfolio_settings';

select proname from pg_proc
where proname in ('portfolio_section_enabled', 'evidence_object_is_public');

select column_name from information_schema.columns
where table_schema = 'public'
  and table_name = 'portfolio_settings'
  and column_name = 'show_about';

-- The view must never return an email the owner did not opt into
select count(*) from public.public_portfolio_settings
where contact_email is not null and show_email = false;  -- must be 0
```

Expected: every table has `rowsecurity = true`, the `evidence` bucket has `public = false`, and
`on_auth_user_created` exists.

### Prove RLS with two accounts

Create two users, add a private project to user A, then:

```sql
select set_config('request.jwt.claims',
  json_build_object('sub', '<USER_A_UUID>', 'role', 'authenticated')::text, true);
set local role authenticated;
select count(*) from projects;   -- A's rows only

reset role;
set local role anon;
select name from projects;       -- only public projects of published portfolios
select * from resumes;           -- zero rows
```

Full checklist: [`SECURITY.md`](SECURITY.md#verification-checklist).

---

## 3. Storage

The storage migration creates the private `evidence` bucket and owner-scoped policies. Nothing
else is required. Confirm:

- bucket id `evidence`
- public: **false**
- file size limit: 10,485,760 bytes
- MIME allow-list includes images, PDF, text, Markdown, CSV, JSON and ZIP

Do **not** make the bucket public. Downloads go through `/api/evidence/[id]/file`, which
re-checks access.

---

## 4. GitHub OAuth App

1. <https://github.com/settings/developers> → **New OAuth App**.
2. Application name: `Prooffolio`
3. Homepage URL: `https://YOUR_ORIGIN`
4. Authorization callback URL: `https://YOUR_ORIGIN/api/github/oauth/callback`
5. Generate a client secret.
6. Decide scopes:
   - `read:user repo` — import public and private repositories the user can access.
   - `read:user public_repo` — public repositories only (least privilege).

Generate the token encryption key:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 5. Environment variables

Set these in Vercel → Project → Settings → Environment Variables. Use the same values for
Preview and Production unless you deliberately run separate Supabase projects.

| Variable                        | Environment | Required for                              |
| ------------------------------- | ----------- | ----------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`          | All         | Canonical URLs, OAuth redirects, metadata |
| `NEXT_PUBLIC_SUPABASE_URL`      | All         | Supabase mode                             |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | All         | Supabase mode                             |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server only | Analytics ingestion                       |
| `GITHUB_CLIENT_ID`              | All         | GitHub connection                         |
| `GITHUB_CLIENT_SECRET`          | Server only | GitHub connection                         |
| `GITHUB_OAUTH_SCOPES`           | Server only | Optional scope override                   |
| `AUTH_SECRET`                   | Server only | Demo session signing, analytics salt      |
| `TOKEN_ENCRYPTION_KEY`          | Server only | GitHub token encryption                   |
| `ANALYTICS_RETENTION_DAYS`      | Server only | Displayed retention window                |

Notes:

- `NEXT_PUBLIC_*` values are embedded in the browser bundle. Everything else is server-only.
- Never prefix the service role key or secrets with `NEXT_PUBLIC_`.
- Generate `AUTH_SECRET` and `TOKEN_ENCRYPTION_KEY` as 32 random bytes.
- Changing `TOKEN_ENCRYPTION_KEY` makes existing GitHub tokens unreadable: users must
  reconnect GitHub.

---

## 6. Deploy to Vercel

1. Push the repository to GitHub.
2. Vercel → **Add New Project** → import the repository.
3. Framework preset: **Next.js**. Build command `npm run build`, install `npm install`
   (or `npm ci`), output handled by Next.js.
4. Node.js version: 20.x or newer.
5. Add the environment variables from §5.
6. Deploy.
7. Add your custom domain, then set `NEXT_PUBLIC_SITE_URL` to the final origin and redeploy.
8. Update the Supabase redirect URLs and GitHub callback to the final origin.

The app runs on the Node.js runtime. The PDF route requires `runtime = "nodejs"` (already set).

---

## 7. Post-deploy verification

Run this checklist against the deployed URL. Do not report the deployment as working until
each item passes.

**Public site**

- [ ] `/` renders the hero and the sample-data preview label.
- [ ] `/features`, `/pricing`, `/about` render and every link resolves.
- [ ] `/explore` lists only published portfolios.
- [ ] A published `/u/<username>` renders; a private one returns 404.
- [ ] Social preview metadata resolves (inspect the `<head>`).

**Authentication**

- [ ] Sign up with a new address → confirmation email arrives (if enabled).
- [ ] Confirm the email → sign in succeeds and lands on `/dashboard`.
- [ ] Sign out → `/dashboard` redirects to `/login`.
- [ ] Forgot password → reset email arrives → new password works.
- [ ] A second account cannot see the first account's projects.

**Core flows**

- [ ] Create a project → appears in the list and on its detail page.
- [ ] Edit it, archive it, restore it, delete it (with confirmation).
- [ ] Upload private evidence (PDF or PNG) → download works for the owner.
- [ ] Sign out and open the evidence file URL → 404.
- [ ] Make the evidence and project public, publish the portfolio → the file is reachable by
      a visitor; a private note on the same project is not.
- [ ] Add a skill and a milestone; complete the milestone → activity records it.
- [ ] Resume: edit, reorder sections, download the PDF → opens with selectable text.
- [ ] Analytics: visit the public page in a private window → a view appears in
      `/dashboard/analytics` within a page refresh.

**Integrations**

- [ ] Connect GitHub → callback returns to settings with a success state.
- [ ] List repositories → import one → metadata is labelled as GitHub-sourced.
- [ ] Refresh metadata → stars/languages update.
- [ ] Disconnect → token deleted, import requires reconnection.
- [ ] Revoke the app on GitHub, then refresh → a clear "reconnect" message, not a crash.

**Security and accessibility**

- [ ] Responses include `X-Content-Type-Options`, `Referrer-Policy` and `X-Frame-Options`.
- [ ] Keyboard-only navigation reaches every control with a visible focus ring.
- [ ] Status is never communicated by colour alone.
- [ ] `/api/resume/pdf` returns 401 when signed out.
- [ ] `/api/analytics` rejects requests from a foreign `Origin`.

---

## 8. Analytics retention

Schedule the purge function in the Supabase SQL editor (requires `pg_cron`):

```sql
create extension if not exists pg_cron;

select cron.schedule(
  'prooffolio-analytics-retention',
  '0 3 * * *',
  $$select public.purge_expired_analytics(90)$$
);
```

Adjust `90` to match `ANALYTICS_RETENTION_DAYS`. Verify with:

```sql
select * from cron.job where jobname = 'prooffolio-analytics-retention';
```

---

## 9. Operations

**Backups**: enable Supabase point-in-time recovery for production. Test a restore before you
need it.

**Secret rotation**

| Secret                      | Rotation                                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| `SUPABASE_SERVICE_ROLE_KEY` | Rotate in Supabase, update Vercel, redeploy.                                                       |
| `GITHUB_CLIENT_SECRET`      | Regenerate the OAuth App secret, update Vercel, redeploy.                                          |
| `AUTH_SECRET`               | Rotating invalidates demo sessions and changes the analytics salt (existing hashes stop matching). |
| `TOKEN_ENCRYPTION_KEY`      | Rotating requires re-encrypting existing tokens or asking users to reconnect. Plan a migration.    |

**Monitoring**

- Vercel: function error rate, duration, 5xx responses.
- Supabase: database connections, slow queries, auth error rate, storage usage.
- Watch for `401` bursts on `/api/evidence/*` (possible probing) and `429` bursts.

**Scaling notes**

- The rate limiter is in-process. Before running more than one instance, move it to a shared
  store.
- Analytics writes use the service-role client; batch or sample them if volume grows.
- Public portfolio pages are `force-dynamic` for correctness. If traffic grows, add a cache
  keyed by portfolio revision and invalidate on publish.

---

## 10. Rollback

- **Code**: Vercel → Deployments → promote the previous successful deployment.
- **Database**: migrations are additive and written to be idempotent. If a migration must be
  undone, write a new forward migration; do not edit an applied one. Restore from PITR only as
  a last resort and reconcile data written after the restore point.
- **Storage**: object deletions are permanent. Take a bucket export before bulk cleanup.

---

## 11. Troubleshooting

| Symptom                                              | Likely cause                                           | Fix                                                                                                |
| ---------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| "Demo workspace" banner in production                | Supabase env vars missing or misspelled                | Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, redeploy.                      |
| Sign-in succeeds then immediately redirects to login | Proxy not running, or cookies rejected                 | Confirm `src/proxy.ts` is deployed (Next 16's proxy convention) and the origin is HTTPS.           |
| Dashboard numbers are all zero                       | Migration not applied, or the new-user trigger missing | Re-run the init migration; check `on_auth_user_created`.                                           |
| Public page 404 for a published portfolio            | Portfolio not published, or no public project          | Publish from settings and make at least one project public.                                        |
| Analytics never records                              | `SUPABASE_SERVICE_ROLE_KEY` missing                    | Add it server-side. In demo mode, data resets on restart.                                          |
| GitHub connect returns an error page                 | Callback URL or client secret mismatch                 | Match `/api/github/oauth/callback` exactly in the OAuth App.                                       |
| GitHub import says "not configured"                  | `TOKEN_ENCRYPTION_KEY` missing or not 32 bytes         | Generate a 64-hex-character key and redeploy.                                                      |
| PDF returns 500                                      | Wrong runtime, or a font/text encoding issue           | Ensure the route runs on Node.js; check the function logs for the digest.                          |
| Uploads fail above ~1 MB                             | Request body limit                                     | `serverActions.bodySizeLimit` is set to 12 MB in `next.config.ts`; confirm the deployment used it. |
| RLS denies the owner's own rows                      | Policies not applied, or session not established       | Re-run the RLS migration and verify `auth.uid()` is populated.                                     |

---

## 12. What remains unverified

Be explicit in your own release notes:

- No live Supabase project was used, so RLS policies and auth flows are **unexecuted**.
- No GitHub OAuth App was used, so the live connection is **unexecuted**.
- No deployment was performed.
- The Playwright suite passes locally against the demo adapter (13/13). It has not been run
  against a deployed environment with Supabase and GitHub configured.
