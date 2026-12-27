-- Migration 1: Private RLS helpers, profiles, rate_limits, and auth triggers

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Utility trigger function for updated_at
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Hostels & rooms are created in migration 2, so add FK constraints there.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'warden')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null unique,
  roll_number text unique,
  phone text,
  branch text,
  semester smallint check (semester is null or semester between 1 and 12),
  hostel_id uuid,
  room_id uuid,
  rejection_reason text,
  approved_by uuid references public.profiles (id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_role_status_idx on public.profiles (role, status);
create index profiles_roll_number_idx on public.profiles (roll_number);
create index profiles_hostel_id_idx on public.profiles (hostel_id);
create index profiles_room_id_idx on public.profiles (room_id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- SECURITY DEFINER helpers scoped strictly to (select auth.uid())
create or replace function private.is_warden()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'warden'
      and status = 'approved'
  );
$$;

create or replace function private.is_approved_student()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'student'
      and status = 'approved'
  );
$$;

revoke execute on function private.is_warden() from public, anon;
revoke execute on function private.is_approved_student() from public, anon;
grant execute on function private.is_warden() to authenticated;
grant execute on function private.is_approved_student() to authenticated;

-- Sign-up trigger: always creates student + pending, ignores client metadata
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_roll text;
  v_phone text;
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
  v_roll := nullif(upper(trim(coalesce(new.raw_user_meta_data ->> 'roll_number', ''))), '');
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');

  insert into public.profiles (id, role, status, full_name, email, roll_number, phone)
  values (new.id, 'student', 'pending', v_full_name, lower(new.email), v_roll, v_phone);

  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Guard protected profile columns against non-warden updates
create or replace function private.guard_profile_protected_columns()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('service_role', 'postgres', 'supabase_admin') then
    return new;
  end if;

  if (select private.is_warden()) then
    return new;
  end if;

  if new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.email is distinct from old.email
     or new.roll_number is distinct from old.roll_number
     or new.hostel_id is distinct from old.hostel_id
     or new.room_id is distinct from old.room_id
     or new.approved_by is distinct from old.approved_by
     or new.approved_at is distinct from old.approved_at
     or new.rejection_reason is distinct from old.rejection_reason then
    raise exception 'Protected profile fields cannot be modified by student';
  end if;

  return new;
end;
$$;

create trigger profiles_guard_protected_columns
  before update on public.profiles
  for each row execute function private.guard_profile_protected_columns();

-- RLS on profiles
alter table public.profiles enable row level security;

create policy profiles_select_own
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy profiles_select_warden
  on public.profiles for select
  to authenticated
  using ((select private.is_warden()));

create policy profiles_update_own_approved_student
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) and (select private.is_approved_student()))
  with check (id = (select auth.uid()) and role = 'student' and status = 'approved');

create policy profiles_update_warden
  on public.profiles for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

-- Database-backed rate limiting (server-only via service_role)
create table public.rate_limits (
  id uuid primary key default gen_random_uuid(),
  action text not null check (action in ('login', 'register', 'password_reset')),
  key_hash text not null,
  attempts integer not null default 1 check (attempts >= 0),
  window_start timestamptz not null default now(),
  locked_until timestamptz,
  unique (action, key_hash)
);

create index rate_limits_locked_until_idx on public.rate_limits (locked_until);

alter table public.rate_limits enable row level security;
-- Intentionally zero policies for anon/authenticated: accessed only via server service_role.
