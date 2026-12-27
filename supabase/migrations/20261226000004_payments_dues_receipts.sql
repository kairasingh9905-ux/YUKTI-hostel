-- Migration 4: Fees, payments, and receipts with RLS

create table public.fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  category text not null,
  amount_paise bigint not null check (amount_paise > 0),
  due_date date not null,
  semester smallint check (semester is null or semester between 1 and 12),
  status text not null default 'unpaid' check (status in ('unpaid', 'partially_paid', 'paid', 'waived')),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index fees_student_status_idx on public.fees (student_id, status);
create index fees_due_date_idx on public.fees (due_date);

create trigger fees_set_updated_at
  before update on public.fees
  for each row execute function private.set_updated_at();

alter table public.fees enable row level security;

create policy fees_select_own
  on public.fees for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy fees_select_warden
  on public.fees for select
  to authenticated
  using ((select private.is_warden()));

create policy fees_insert_warden
  on public.fees for insert
  to authenticated
  with check ((select private.is_warden()));

create policy fees_update_warden
  on public.fees for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  fee_id uuid not null references public.fees (id) on delete restrict,
  student_id uuid not null references public.profiles (id) on delete cascade,
  amount_paise bigint not null check (amount_paise > 0),
  payment_method text not null,
  reference_no text unique,
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  paid_at timestamptz,
  recorded_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index payments_student_created_idx on public.payments (student_id, created_at desc);
create index payments_fee_id_idx on public.payments (fee_id);
create index payments_status_idx on public.payments (status);

alter table public.payments enable row level security;

create policy payments_select_own
  on public.payments for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy payments_select_warden
  on public.payments for select
  to authenticated
  using ((select private.is_warden()));

create policy payments_insert_warden
  on public.payments for insert
  to authenticated
  with check ((select private.is_warden()));

create policy payments_update_warden
  on public.payments for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.payments (id),
  student_id uuid not null references public.profiles (id) on delete cascade,
  receipt_number text not null unique,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  notes text,
  issued_by uuid not null references public.profiles (id),
  issued_at timestamptz not null default now()
);

create index receipts_student_issued_idx on public.receipts (student_id, issued_at desc);
create index receipts_payment_id_idx on public.receipts (payment_id);

alter table public.receipts enable row level security;

create policy receipts_select_own
  on public.receipts for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy receipts_select_warden
  on public.receipts for select
  to authenticated
  using ((select private.is_warden()));

create policy receipts_insert_warden
  on public.receipts for insert
  to authenticated
  with check ((select private.is_warden()));
