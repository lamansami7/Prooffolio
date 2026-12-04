-- ===========================================================================
-- Prooffolio — operational functions
-- ===========================================================================

-- Analytics retention ------------------------------------------------------
-- Privacy policy (docs/SECURITY.md) promises that raw analytics events are
-- deleted after a bounded window. Schedule this function with pg_cron:
--
--   select cron.schedule('prooffolio-analytics-retention', '0 3 * * *',
--                        $$select public.purge_expired_analytics(90)$$);
--
-- It is intentionally not scheduled by the migration itself: retention is an
-- operational decision that should be visible in the project's configuration.
create or replace function public.purge_expired_analytics(retain_days integer default 90)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed integer;
begin
  if retain_days < 1 then
    raise exception 'retain_days must be at least 1';
  end if;

  delete from public.portfolio_analytics
  where created_at < now() - make_interval(days => retain_days);

  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.purge_expired_analytics(integer) from public;

-- Integrity guard -----------------------------------------------------------
-- Evidence and milestones must always point at a project owned by the same
-- user. Composite foreign keys make that impossible to violate even if the
-- application has a bug.
create unique index if not exists projects_id_user_idx on public.projects (id, user_id);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'evidence_project_owner_fk'
  ) then
    alter table public.evidence
      add constraint evidence_project_owner_fk
      foreign key (project_id, user_id)
      references public.projects (id, user_id)
      on delete cascade
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'milestones_project_owner_fk'
  ) then
    alter table public.milestones
      add constraint milestones_project_owner_fk
      foreign key (project_id, user_id)
      references public.projects (id, user_id)
      on delete cascade
      not valid;
  end if;
end;
$$;

-- Existing rows created before the constraint was added are validated here.
alter table public.evidence validate constraint evidence_project_owner_fk;
alter table public.milestones validate constraint milestones_project_owner_fk;
