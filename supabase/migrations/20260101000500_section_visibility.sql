-- ============================================================================
-- Prooffolio — section visibility helper
-- ----------------------------------------------------------------------------
-- Migration 004 made `portfolio_settings` owner-only because it carries
-- `contact_email`. Five public SELECT policies still queried that table
-- directly; policy subqueries run as the calling role, so `anon` would see zero
-- settings rows and public milestones, education, experience, certifications
-- and achievements would silently disappear.
--
-- This helper reads the settings as its owner (SECURITY DEFINER, pinned
-- search_path), returns false unless the portfolio is published, and is the
-- single place that understands section flags. The five policies are recreated
-- to call it. Migration 001 is left untouched.
-- ============================================================================

create or replace function public.portfolio_section_enabled(owner uuid, section text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (
      select case section
        when 'milestones' then ps.show_milestones
        when 'education' then ps.show_education
        when 'experience' then ps.show_experience
        when 'certifications' then ps.show_certifications
        when 'achievements' then ps.show_achievements
        when 'skills' then ps.show_skills
        when 'github' then ps.show_github
        else false
      end
      from public.portfolio_settings ps
      where ps.user_id = owner
        and ps.is_published = true
    ),
    false
  );
$$;

revoke all on function public.portfolio_section_enabled(uuid, text) from public;
grant execute on function public.portfolio_section_enabled(uuid, text) to anon, authenticated;

drop policy if exists "milestones read own or public" on public.milestones;
create policy "milestones read own or public"
  on public.milestones for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      public.project_is_public(project_id)
      and public.portfolio_section_enabled(user_id, 'milestones')
    )
  );

drop policy if exists "education read own or public" on public.education;
create policy "education read own or public"
  on public.education for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and public.portfolio_section_enabled(user_id, 'education')
    )
  );

drop policy if exists "experience read own or public" on public.experience;
create policy "experience read own or public"
  on public.experience for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and public.portfolio_section_enabled(user_id, 'experience')
    )
  );

drop policy if exists "certifications read own or public" on public.certifications;
create policy "certifications read own or public"
  on public.certifications for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and public.portfolio_section_enabled(user_id, 'certifications')
    )
  );

drop policy if exists "achievements read own or public" on public.achievements;
create policy "achievements read own or public"
  on public.achievements for select
  to anon, authenticated
  using (
    user_id = auth.uid()
    or (
      is_public = true
      and public.portfolio_is_published(user_id)
      and public.portfolio_section_enabled(user_id, 'achievements')
    )
  );
