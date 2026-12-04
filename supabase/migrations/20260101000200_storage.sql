-- ===========================================================================
-- Prooffolio — storage policies
-- ---------------------------------------------------------------------------
-- The `evidence` bucket is PRIVATE. Uploaded files are never directly public:
--
--   * Owners can read their own objects (first path segment = auth.uid()).
--   * Everyone else reaches published evidence through
--     /api/evidence/[id]/file, which verifies visibility on the server and
--     streams the object with the service role.
--
-- Storing objects under `<user_id>/<uuid>.<ext>` is what makes the path prefix
-- check meaningful, so the application always builds paths that way.
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'evidence',
  'evidence',
  false,
  10485760, -- 10 MiB, matches the application-side limit
  array[
    'image/png', 'image/jpeg', 'image/webp', 'image/gif',
    'application/pdf',
    'text/plain', 'text/markdown', 'text/csv',
    'application/json',
    'application/zip'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "evidence objects owner read" on storage.objects;
create policy "evidence objects owner read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "evidence objects owner insert" on storage.objects;
create policy "evidence objects owner insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "evidence objects owner update" on storage.objects;
create policy "evidence objects owner update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "evidence objects owner delete" on storage.objects;
create policy "evidence objects owner delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
