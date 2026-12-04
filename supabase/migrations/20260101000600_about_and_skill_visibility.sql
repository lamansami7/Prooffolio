-- ============================================================================
-- Prooffolio — About visibility and skills privacy
-- ----------------------------------------------------------------------------
-- 1. The About section was the only public section without a switch. It gets a
--    `show_about` column (default true, so existing portfolios are unchanged).
-- 2. The public settings view is recreated to expose that column. `create or
--    replace view` may only append columns, so `show_about` is added last; the
--    app reads columns by name.
-- 3. `technologies` and `project_technologies` were still public whenever a
--    portfolio was published, even with `show_skills = false`. Anonymous REST
--    clients could therefore read a hidden skill catalogue. Both policies now
--    consult `portfolio_section_enabled(owner, 'skills')` from migration 005.
-- ============================================================================

alter table public.portfolio_settings
  add column if not exists show_about boolean not null default true;

-- Archiving keeps status = 'archived' (so every badge and filter agrees) and
-- remembers what the project was, so restoring never guesses.
alter table public.projects
  add column if not exists archived_from_status text
  check (archived_from_status in ('planning', 'in_progress', 'completed'));

create or replace view public.public_portfolio_settings
with (security_invoker = false) as
select
  id,
  user_id,
  is_published,
  headline,
  about,
  show_email,
  case when show_email then contact_email else null end as contact_email,
  show_education,
  show_experience,
  show_certifications,
  show_achievements,
  show_skills,
  show_milestones,
  show_github,
  case
    when show_github then (
      select g.login
      from public.github_connections g
      where g.user_id = s.user_id and g.revoked_at is null
      limit 1
    )
    else null
  end as github_login,
  seo_title,
  seo_description,
  social_links,
  published_at,
  created_at,
  updated_at,
  show_about
from public.portfolio_settings s
where s.is_published = true;

revoke all on public.public_portfolio_settings from public;
grant select on public.public_portfolio_settings to anon, authenticated;

comment on view public.public_portfolio_settings is
  'Published portfolio settings safe for anonymous reads; contact_email is null unless show_email is true.';

drop policy if exists "technologies read own or public" on public.technologies;
create policy "technologies read own or public"
  on public.technologies for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and public.portfolio_section_enabled(user_id, 'skills')
    )
  );

drop policy if exists "project_technologies read" on public.project_technologies;
create policy "project_technologies read"
  on public.project_technologies for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      public.project_is_public(project_id)
      and public.portfolio_section_enabled(user_id, 'skills')
    )
  );
