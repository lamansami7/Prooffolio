-- ===========================================================================
-- Prooffolio — initial schema
-- ---------------------------------------------------------------------------
-- Conventions
--   * UUID primary keys (gen_random_uuid) for every table.
--   * Every user-owned row carries `user_id` referencing auth.users.
--   * `profiles.id` equals the auth user id, so `user_id` is kept identical to
--     keep the ownership contract uniform across the application.
--   * Timestamps are `timestamptz`; the app serialises them as ISO strings.
--   * Nothing in this file grants access: RLS policies live in the next
--     migration and are the only path to data.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at honest without trusting the client.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  display_name text not null check (char_length(display_name) between 1 and 80),
  headline text check (char_length(headline) <= 120),
  bio text check (char_length(bio) <= 2000),
  location text check (char_length(location) <= 120),
  website_url text check (website_url is null or website_url ~* '^https?://'),
  avatar_url text check (avatar_url is null or avatar_url ~* '^https?://'),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));
create index if not exists profiles_user_id_idx on public.profiles (user_id);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- portfolio_settings
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  is_published boolean not null default false,
  headline text check (char_length(headline) <= 140),
  about text check (char_length(about) <= 4000),
  show_email boolean not null default false,
  contact_email text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  show_education boolean not null default true,
  show_experience boolean not null default true,
  show_certifications boolean not null default true,
  show_achievements boolean not null default true,
  show_skills boolean not null default true,
  show_milestones boolean not null default true,
  show_github boolean not null default true,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 200),
  social_links jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists portfolio_settings_set_updated_at on public.portfolio_settings;
create trigger portfolio_settings_set_updated_at
  before update on public.portfolio_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  short_description text not null default '' check (char_length(short_description) <= 280),
  description text not null default '' check (char_length(description) <= 20000),
  category text not null default 'Other' check (char_length(category) between 1 and 40),
  status text not null default 'planning' check (status in ('planning', 'in_progress', 'completed', 'archived')),
  repo_url text check (repo_url is null or repo_url ~* '^https?://'),
  repo_full_name text,
  demo_url text check (demo_url is null or demo_url ~* '^https?://'),
  image_url text check (image_url is null or image_url ~* '^https?://'),
  start_date date,
  completion_date date,
  challenges text check (char_length(challenges) <= 5000),
  solutions text check (char_length(solutions) <= 5000),
  lessons text check (char_length(lessons) <= 5000),
  future_improvements text check (char_length(future_improvements) <= 5000),
  is_public boolean not null default false,
  is_featured boolean not null default false,
  source text not null default 'manual' check (source in ('manual', 'github')),
  github_meta jsonb,
  github_synced_at timestamptz,
  archived_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_slug_unique unique (user_id, slug),
  constraint projects_dates_ordered check (
    start_date is null or completion_date is null or completion_date >= start_date
  )
);

create index if not exists projects_user_updated_idx on public.projects (user_id, updated_at desc);
create index if not exists projects_public_idx on public.projects (is_public, status) where is_public;
create index if not exists projects_user_slug_idx on public.projects (user_id, slug);

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- technologies (the user's skill/technology catalogue)
-- ---------------------------------------------------------------------------
create table if not exists public.technologies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  category text not null default 'Other' check (char_length(category) <= 40),
  last_used_on date,
  is_public boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint technologies_name_unique unique (user_id, name)
);

create index if not exists technologies_user_idx on public.technologies (user_id, category, name);

drop trigger if exists technologies_set_updated_at on public.technologies;
create trigger technologies_set_updated_at
  before update on public.technologies
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- project_technologies (join table)
-- ---------------------------------------------------------------------------
create table if not exists public.project_technologies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  technology_id uuid not null references public.technologies (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint project_technologies_unique unique (project_id, technology_id)
);

create index if not exists project_technologies_project_idx on public.project_technologies (project_id);
create index if not exists project_technologies_technology_idx on public.project_technologies (technology_id);

-- ---------------------------------------------------------------------------
-- evidence
-- ---------------------------------------------------------------------------
create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 2000),
  evidence_type text not null default 'documentation' check (
    evidence_type in ('screenshot', 'documentation', 'test_report', 'release', 'demo', 'note', 'deployment')
  ),
  url text check (url is null or url ~* '^https?://'),
  file_path text,
  file_name text,
  file_size integer check (file_size is null or file_size between 0 and 10485760),
  mime_type text,
  occurred_on date not null default current_date,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  origin text not null default 'user' check (origin in ('user', 'github')),
  link_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint evidence_has_source check (url is not null or file_path is not null or evidence_type = 'note')
);

create index if not exists evidence_user_idx on public.evidence (user_id, occurred_on desc);
create index if not exists evidence_project_idx on public.evidence (project_id);

drop trigger if exists evidence_set_updated_at on public.evidence;
create trigger evidence_set_updated_at
  before update on public.evidence
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- milestones
-- ---------------------------------------------------------------------------
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 2000),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  completed_at timestamptz,
  due_on date,
  position integer not null default 0,
  evidence_id uuid references public.evidence (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists milestones_project_idx on public.milestones (project_id, position);
create index if not exists milestones_user_idx on public.milestones (user_id, status);

drop trigger if exists milestones_set_updated_at on public.milestones;
create trigger milestones_set_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- resume entities
-- ---------------------------------------------------------------------------
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  institution text not null check (char_length(institution) between 1 and 160),
  degree text not null check (char_length(degree) between 1 and 160),
  field text,
  start_year integer check (start_year is null or start_year between 1950 and 2100),
  end_year integer check (end_year is null or end_year between 1950 and 2100),
  grade text,
  description text check (char_length(description) <= 2000),
  is_public boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.experience (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company text not null check (char_length(company) between 1 and 160),
  title text not null check (char_length(title) between 1 and 160),
  location text,
  start_date date not null,
  end_date date,
  is_current boolean not null default false,
  description text check (char_length(description) <= 4000),
  is_public boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint experience_dates_ordered check (end_date is null or end_date >= start_date)
);

create table if not exists public.certifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  issuer text not null check (char_length(issuer) between 1 and 160),
  issued_on date,
  expires_on date,
  credential_url text check (credential_url is null or credential_url ~* '^https?://'),
  credential_id text,
  is_public boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 2000),
  achieved_on date,
  url text check (url is null or url ~* '^https?://'),
  is_public boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists education_user_idx on public.education (user_id, position);
create index if not exists experience_user_idx on public.experience (user_id, start_date desc);
create index if not exists certifications_user_idx on public.certifications (user_id, issued_on desc);
create index if not exists achievements_user_idx on public.achievements (user_id, achieved_on desc);

do $$
declare
  target text;
begin
  foreach target in array array['education', 'experience', 'certifications', 'achievements']
  loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I', target, target);
    execute format(
      'create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      target, target
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- resumes
-- ---------------------------------------------------------------------------
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'My Resume' check (char_length(title) between 1 and 120),
  template text not null default 'classic' check (template in ('classic', 'modern', 'compact')),
  contact jsonb not null default '{}'::jsonb,
  summary text check (summary is null or char_length(summary) <= 3000),
  section_order text[] not null default array['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements'],
  included_project_ids uuid[] not null default '{}'::uuid[],
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists resumes_one_default_idx on public.resumes (user_id) where is_default;
create index if not exists resumes_user_idx on public.resumes (user_id, updated_at desc);

drop trigger if exists resumes_set_updated_at on public.resumes;
create trigger resumes_set_updated_at
  before update on public.resumes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- github_connections
-- ---------------------------------------------------------------------------
create table if not exists public.github_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  github_user_id bigint not null,
  login text not null,
  avatar_url text,
  name text,
  scopes text,
  token_cipher text not null,
  connected_at timestamptz not null default now(),
  last_synced_at timestamptz,
  revoked_at timestamptz
);

-- ---------------------------------------------------------------------------
-- portfolio_analytics
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_analytics (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null check (event_type in ('portfolio_view', 'project_view')),
  project_id uuid references public.projects (id) on delete set null,
  path text not null check (char_length(path) <= 300),
  referrer_host text check (referrer_host is null or char_length(referrer_host) <= 120),
  visitor_hash text check (visitor_hash is null or char_length(visitor_hash) <= 64),
  created_at timestamptz not null default now()
);

create index if not exists analytics_owner_created_idx on public.portfolio_analytics (owner_id, created_at desc);
create index if not exists analytics_project_idx on public.portfolio_analytics (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- activity_events
-- ---------------------------------------------------------------------------
create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  type text not null check (
    type in (
      'project_created', 'project_updated', 'project_published', 'project_unpublished',
      'project_archived', 'project_deleted', 'evidence_added', 'evidence_removed',
      'milestone_completed', 'milestone_created', 'github_connected', 'github_disconnected',
      'github_refreshed', 'portfolio_published', 'portfolio_unpublished', 'resume_updated',
      'technology_added'
    )
  ),
  message text not null check (char_length(message) <= 300),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_user_created_idx on public.activity_events (user_id, created_at desc);
create index if not exists activity_project_idx on public.activity_events (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- New auth user -> profile + settings + default resume
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  candidate text;
  suffix integer := 0;
begin
  base_username := regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9]+', '-', 'g');
  base_username := trim(both '-' from base_username);
  if char_length(base_username) < 3 then
    base_username := 'developer';
  end if;
  base_username := left(base_username, 24);

  candidate := base_username;
  while exists (select 1 from public.profiles where username = candidate) loop
    suffix := suffix + 1;
    candidate := left(base_username, 20) || '-' || suffix::text;
  end loop;

  insert into public.profiles (id, user_id, username, display_name)
  values (
    new.id,
    new.id,
    candidate,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;

  insert into public.portfolio_settings (user_id) values (new.id)
  on conflict (user_id) do nothing;

  insert into public.resumes (user_id, title, is_default) values (new.id, 'My Resume', true)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
