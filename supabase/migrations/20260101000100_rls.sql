-- ===========================================================================
-- Prooffolio — Row Level Security
-- ---------------------------------------------------------------------------
-- Model
--   * Private data: only `auth.uid() = user_id` can read or write.
--   * Public data: readable by `anon` only when ALL of these hold:
--       1. the portfolio is published (portfolio_settings.is_published),
--       2. the row itself is explicitly public,
--       3. for projects, the project is not archived.
--   * Anything not covered by a policy is denied.
--
-- Helper functions are SECURITY DEFINER so that a policy on one table can ask
-- about another table without recursing into that table's policies.
-- ===========================================================================

create or replace function public.portfolio_is_published(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.portfolio_settings ps
    where ps.user_id = owner
      and ps.is_published = true
  );
$$;

create or replace function public.project_is_public(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = target
      and p.is_public = true
      and p.archived_at is null
      and p.status <> 'archived'
      and public.portfolio_is_published(p.user_id)
  );
$$;

revoke all on function public.portfolio_is_published(uuid) from public;
revoke all on function public.project_is_public(uuid) from public;
grant execute on function public.portfolio_is_published(uuid) to anon, authenticated;
grant execute on function public.project_is_public(uuid) to anon, authenticated;

-- Enable RLS everywhere first; then add the allow-list policies.
alter table public.profiles enable row level security;
alter table public.portfolio_settings enable row level security;
alter table public.projects enable row level security;
alter table public.technologies enable row level security;
alter table public.project_technologies enable row level security;
alter table public.evidence enable row level security;
alter table public.milestones enable row level security;
alter table public.education enable row level security;
alter table public.experience enable row level security;
alter table public.certifications enable row level security;
alter table public.achievements enable row level security;
alter table public.resumes enable row level security;
alter table public.github_connections enable row level security;
alter table public.portfolio_analytics enable row level security;
alter table public.activity_events enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
drop policy if exists "profiles read own or public" on public.profiles;
create policy "profiles read own or public"
  on public.profiles for select
  to anon, authenticated
  using (user_id = auth.uid() or public.portfolio_is_published(user_id));

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own"
  on public.profiles for insert
  to authenticated
  with check (user_id = auth.uid() and id = auth.uid() and is_demo = false);

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own"
  on public.profiles for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- portfolio_settings
-- ---------------------------------------------------------------------------
drop policy if exists "settings read own or published" on public.portfolio_settings;
create policy "settings read own or published"
  on public.portfolio_settings for select
  to anon, authenticated
  using (user_id = auth.uid() or is_published = true);

drop policy if exists "settings insert own" on public.portfolio_settings;
create policy "settings insert own"
  on public.portfolio_settings for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "settings update own" on public.portfolio_settings;
create policy "settings update own"
  on public.portfolio_settings for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
drop policy if exists "projects read own or public" on public.projects;
create policy "projects read own or public"
  on public.projects for select
  to anon, authenticated
  using (user_id = auth.uid() or public.project_is_public(id));

drop policy if exists "projects insert own" on public.projects;
create policy "projects insert own"
  on public.projects for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "projects update own" on public.projects;
create policy "projects update own"
  on public.projects for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "projects delete own" on public.projects;
create policy "projects delete own"
  on public.projects for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- technologies
-- ---------------------------------------------------------------------------
drop policy if exists "technologies read own or public" on public.technologies;
create policy "technologies read own or public"
  on public.technologies for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (is_public = true and public.portfolio_is_published(user_id))
  );

drop policy if exists "technologies write own" on public.technologies;
create policy "technologies write own"
  on public.technologies for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- project_technologies
-- ---------------------------------------------------------------------------
drop policy if exists "project_technologies read" on public.project_technologies;
create policy "project_technologies read"
  on public.project_technologies for select
  to anon, authenticated
  using (user_id = auth.uid() or public.project_is_public(project_id));

drop policy if exists "project_technologies write own" on public.project_technologies;
create policy "project_technologies write own"
  on public.project_technologies for all
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
    and exists (select 1 from public.technologies t where t.id = technology_id and t.user_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- evidence
-- ---------------------------------------------------------------------------
drop policy if exists "evidence read own or public" on public.evidence;
create policy "evidence read own or public"
  on public.evidence for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (visibility = 'public' and public.project_is_public(project_id))
  );

drop policy if exists "evidence insert own" on public.evidence;
create policy "evidence insert own"
  on public.evidence for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

drop policy if exists "evidence update own" on public.evidence;
create policy "evidence update own"
  on public.evidence for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "evidence delete own" on public.evidence;
create policy "evidence delete own"
  on public.evidence for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- milestones
-- ---------------------------------------------------------------------------
drop policy if exists "milestones read own or public" on public.milestones;
create policy "milestones read own or public"
  on public.milestones for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      public.project_is_public(project_id)
      and exists (
        select 1 from public.portfolio_settings ps
        where ps.user_id = milestones.user_id and ps.show_milestones = true
      )
    )
  );

drop policy if exists "milestones write own" on public.milestones;
create policy "milestones write own"
  on public.milestones for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- resume-style tables: readable publicly only when the row opts in
-- ---------------------------------------------------------------------------
drop policy if exists "education read own or public" on public.education;
create policy "education read own or public"
  on public.education for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and exists (
        select 1 from public.portfolio_settings ps
        where ps.user_id = education.user_id and ps.show_education = true
      )
    )
  );
drop policy if exists "education write own" on public.education;
create policy "education write own"
  on public.education for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "experience read own or public" on public.experience;
create policy "experience read own or public"
  on public.experience for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and exists (
        select 1 from public.portfolio_settings ps
        where ps.user_id = experience.user_id and ps.show_experience = true
      )
    )
  );
drop policy if exists "experience write own" on public.experience;
create policy "experience write own"
  on public.experience for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "certifications read own or public" on public.certifications;
create policy "certifications read own or public"
  on public.certifications for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and exists (
        select 1 from public.portfolio_settings ps
        where ps.user_id = certifications.user_id and ps.show_certifications = true
      )
    )
  );
drop policy if exists "certifications write own" on public.certifications;
create policy "certifications write own"
  on public.certifications for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "achievements read own or public" on public.achievements;
create policy "achievements read own or public"
  on public.achievements for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and exists (
        select 1 from public.portfolio_settings ps
        where ps.user_id = achievements.user_id and ps.show_achievements = true
      )
    )
  );
drop policy if exists "achievements write own" on public.achievements;
create policy "achievements write own"
  on public.achievements for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- resumes — never public. A resume contains contact details the user may not
-- have agreed to publish; the public portfolio renders structured data.
-- ---------------------------------------------------------------------------
drop policy if exists "resumes owner only" on public.resumes;
create policy "resumes owner only"
  on public.resumes for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- github_connections — owner only. The ciphertext is useless without the
-- server-held encryption key, and no policy ever exposes it to anon.
-- ---------------------------------------------------------------------------
drop policy if exists "github connections owner only" on public.github_connections;
create policy "github connections owner only"
  on public.github_connections for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- portfolio_analytics — read by the owner only. There is deliberately no
-- INSERT policy: events are written by a server route using the service role
-- after it verifies the target portfolio is published, which keeps forged
-- analytics out of the database.
-- ---------------------------------------------------------------------------
drop policy if exists "analytics read own" on public.portfolio_analytics;
create policy "analytics read own"
  on public.portfolio_analytics for select
  to authenticated
  using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- activity_events — private to the owner.
-- ---------------------------------------------------------------------------
drop policy if exists "activity read own" on public.activity_events;
create policy "activity read own"
  on public.activity_events for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "activity insert own" on public.activity_events;
create policy "activity insert own"
  on public.activity_events for insert
  to authenticated
  with check (user_id = auth.uid());
