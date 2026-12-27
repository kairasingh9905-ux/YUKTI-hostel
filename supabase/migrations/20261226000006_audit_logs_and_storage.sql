-- Migration 6: Append-only audit_logs and private Storage buckets with policies

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles (id),
  actor_role text not null,
  action text not null,
  target_table text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id);
create index audit_logs_target_idx on public.audit_logs (target_table, target_id);

alter table public.audit_logs enable row level security;

create policy audit_logs_select_warden
  on public.audit_logs for select
  to authenticated
  using ((select private.is_warden()));

create policy audit_logs_insert_warden
  on public.audit_logs for insert
  to authenticated
  with check (actor_id = (select auth.uid()) and (select private.is_warden()));
-- Intentionally NO UPDATE or DELETE policies for any role.

-- Private Storage buckets: PDF, JPG, PNG up to 5 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'student-documents',
    'student-documents',
    false,
    5242880,
    array['application/pdf', 'image/jpeg', 'image/png']
  ),
  (
    'payment-receipts',
    'payment-receipts',
    false,
    5242880,
    array['application/pdf', 'image/jpeg', 'image/png']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS: student-documents
create policy student_documents_insert_own
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'student-documents'
    and (select private.is_approved_student())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy student_documents_select_own
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'student-documents'
    and (select private.is_approved_student())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy student_documents_select_warden
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'student-documents'
    and (select private.is_warden())
  );

-- Storage RLS: payment-receipts
create policy payment_receipts_select_own
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (select private.is_approved_student())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy payment_receipts_select_warden
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (select private.is_warden())
  );

create policy payment_receipts_insert_warden
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (select private.is_warden())
  );
