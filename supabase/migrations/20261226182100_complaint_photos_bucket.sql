-- Migration U2: Private complaint-photos Storage bucket & optional photo columns on complaints

alter table public.complaints
  add column if not exists photo_path text unique,
  add column if not exists photo_name text,
  add column if not exists photo_mime text
    check (photo_mime is null or photo_mime in ('image/jpeg', 'image/png', 'image/webp')),
  add column if not exists photo_size integer
    check (photo_size is null or (photo_size > 0 and photo_size <= 5242880));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'complaint-photos',
  'complaint-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Students can upload & read ONLY their own prefix ({auth.uid()}/*)
create policy complaint_photos_insert_own
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'complaint-photos'
    and (select private.is_approved_student())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy complaint_photos_select_own
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'complaint-photos'
    and (select private.is_approved_student())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Warden, admin, and mess_manager can read via short-lived signed URLs
create policy complaint_photos_select_staff
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'complaint-photos'
    and (select private.has_role(array['warden', 'admin', 'mess_manager']))
  );
