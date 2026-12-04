-- ============================================================================
-- Prooffolio — public exposure hardening
-- ----------------------------------------------------------------------------
-- 1. `portfolio_settings` used to be selectable by `anon` for every published
--    portfolio. That exposed `contact_email` even when `show_email` was false.
--    The table is now owner-only; public reads go through a view that returns a
--    null email unless the owner explicitly opted in.
-- 2. Objects in the private `evidence` bucket were readable only by their
--    owner, so the evidence route (which authorises the viewer itself) could not
--    stream a public file with the visitor's client. A SECURITY DEFINER
--    predicate now lets anonymous visitors read exactly those objects whose
--    evidence row is public, on a public project, in a published portfolio.
-- ============================================================================

drop policy if exists "settings read own or published" on public.portfolio_settings;

drop policy if exists "settings read own" on public.portfolio_settings;
create policy "settings read own"
  on public.portfolio_settings for select
  to authenticated
  using (user_id = auth.uid());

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
  updated_at
from public.portfolio_settings s
where s.is_published = true;

revoke all on public.public_portfolio_settings from public;
grant select on public.public_portfolio_settings to anon, authenticated;

comment on view public.public_portfolio_settings is
  'Published portfolio settings safe for anonymous reads; contact_email is null unless show_email is true.';

create or replace function public.evidence_object_is_public(object_name text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.evidence e
    join public.projects p on p.id = e.project_id
    join public.portfolio_settings s on s.user_id = e.user_id
    where e.file_path = object_name
      and e.visibility = 'public'
      and p.is_public = true
      and p.archived_at is null
      and p.status in ('planning', 'in_progress', 'completed')
      and s.is_published = true
  );
$$;

revoke all on function public.evidence_object_is_public(text) from public;
grant execute on function public.evidence_object_is_public(text) to anon, authenticated;

drop policy if exists "evidence objects public read" on storage.objects;
create policy "evidence objects public read"
  on storage.objects for select
  to anon, authenticated
  using (
    bucket_id = 'evidence'
    and public.evidence_object_is_public(name)
  );
