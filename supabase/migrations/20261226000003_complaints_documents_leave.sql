-- Migration 3: Complaints, documents, and submit-only leave_applications with RLS

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('hostel', 'query', 'mess', 'maintenance')),
  subject text not null,
  description text not null,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  warden_response text,
  resolved_by uuid references public.profiles (id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index complaints_student_created_idx on public.complaints (student_id, created_at desc);
create index complaints_status_category_idx on public.complaints (status, category);

create trigger complaints_set_updated_at
  before update on public.complaints
  for each row execute function private.set_updated_at();

alter table public.complaints enable row level security;

create policy complaints_select_own
  on public.complaints for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy complaints_insert_own
  on public.complaints for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'open'
    and (select private.is_approved_student())
  );

create policy complaints_select_warden
  on public.complaints for select
  to authenticated
  using ((select private.is_warden()));

create policy complaints_update_warden
  on public.complaints for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

-- Documents metadata (files stored in private bucket student-documents)
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  doc_type text not null,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  status text not null default 'uploaded' check (status in ('uploaded', 'verified', 'rejected')),
  warden_note text,
  verified_by uuid references public.profiles (id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index documents_student_created_idx on public.documents (student_id, created_at desc);
create index documents_status_idx on public.documents (status);

alter table public.documents enable row level security;

create policy documents_select_own
  on public.documents for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy documents_insert_own
  on public.documents for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'uploaded'
    and (select private.is_approved_student())
  );

create policy documents_select_warden
  on public.documents for select
  to authenticated
  using ((select private.is_warden()));

create policy documents_update_warden
  on public.documents for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

-- Submit-only leave applications: NO approve, reject, edit, or delete
create table public.leave_applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null,
  destination text not null,
  emergency_contact text not null,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  created_at timestamptz not null default now()
);

create index leave_applications_student_created_idx on public.leave_applications (student_id, created_at desc);
create index leave_applications_dates_idx on public.leave_applications (start_date, end_date);

alter table public.leave_applications enable row level security;

create policy leave_applications_select_own
  on public.leave_applications for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy leave_applications_insert_own
  on public.leave_applications for insert
  to authenticated
  with check (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy leave_applications_select_warden
  on public.leave_applications for select
  to authenticated
  using ((select private.is_warden()));
-- Intentionally NO UPDATE or DELETE policies for any role.
