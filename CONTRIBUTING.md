# Contributing to Prooffolio

Thanks for taking the time to contribute. This project values working software, honest
documentation and security over clever abstractions.

---

## Getting set up

```bash
git clone https://github.com/lamansami7/prooffolio.git
cd prooffolio
npm install
cp .env.example .env.local   # optional; the app runs in demo mode without it
npm run dev
```

You do **not** need Supabase or GitHub credentials to work on the UI, validation, the demo
adapter or most of the test suite.

---

## Before you start

1. Open an issue describing the change, unless it is a typo or a one-line fix.
2. For security issues, do **not** open a public issue. Follow [`docs/SECURITY.md`](docs/SECURITY.md).
3. Check `git status` and work on a branch:

```bash
git switch -c feat/short-description
```

---

## Standards

- **TypeScript strict.** No `any` without a comment explaining why. Prefer `unknown` and
  narrowing.
- **Server-side authorization.** Every new page, action or route must resolve the user on the
  server and scope data by `user_id`. Never rely on hidden UI or client checks.
- **Validate every mutation** with Zod. Read `FormData` with the helpers in `src/lib/form.ts`.
- **Never leak internals.** Use `AppError` subclasses and safe messages. Do not return SQL
  errors, stack traces, tokens or other users' identifiers.
- **Use the design tokens.** No hard-coded hex colours in components. Status must pair an icon
  and a label, never colour alone.
- **Accessibility is part of done.** Labels tied to inputs, visible focus, keyboard operation,
  semantic headings, live regions for async errors.
- **Honest copy.** No invented metrics, testimonials, user counts or "verified" badges. Label
  sample/demo content.
- **Keep dependencies lean.** Justify a new dependency in the pull request; do not add one for
  something the platform already does.

### File conventions

- Server components by default; add `"use client"` only for interaction.
- Data access goes through `getDataStore()`. Do not import the Supabase client into a
  component.
- Keep SQL changes in a new timestamped migration in `supabase/migrations/`. Never edit an
  applied migration; add a follow-up.
- Add RLS for any new table in the same change and include a policy test note in the PR.

---

## Checks

Run all of these before opening a pull request:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

If you touched browser-facing flows, also run the end-to-end suite:

```bash
npx playwright install --with-deps chromium
npm run test:e2e
```

Add tests for new behaviour:

- validation and pure logic → `tests/unit/`
- store behaviour, privacy and authorization → `tests/integration/`
- user journeys → `tests/e2e/`

Security-sensitive changes must include a test that proves the denial case, not only the
success case.

---

## Commits

- One logical change per commit.
- Write the subject in the imperative mood: `add evidence download authorization`.
- Explain _why_ in the body when the reason is not obvious.
- Never commit `.env.local`, keys, tokens, dumps or generated build output.
- Do not force-push shared branches or rewrite published history.

---

## Pull requests

Include:

- what changed and why;
- how you verified it (commands and results);
- screenshots for visual changes (before/after if relevant);
- anything still requiring configuration or credentials;
- known limitations you introduced or discovered.

A reviewer may ask you to split a large pull request. That is normal.

---

## Documentation

If you change behaviour, update the affected document in the same pull request:

- `README.md` — user-visible capabilities and setup;
- `docs/ARCHITECTURE.md` — structure and data flow;
- `docs/SECURITY.md` — controls, threat model, limitations;
- `docs/DEPLOYMENT.md` — configuration and operations.

Do not mark something as verified unless you actually ran it.
