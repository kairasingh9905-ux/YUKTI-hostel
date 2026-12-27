-- Migration U1: Expand to 6 roles with admin-only role assignment guard
-- Existing student and warden users continue working unchanged.

-- 1. Expand profiles.role CHECK constraint to 6 roles
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('student', 'warden', 'mess_manager', 'guard', 'accountant', 'admin'));

-- 2. Role helper functions in private schema (SECURITY DEFINER, scoped to auth.uid())
create or replace function private.has_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and status = 'approved'
      and role = any(allowed_roles)
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.has_role(array['admin']));
$$;

-- Existing is_warden() now includes admin so existing warden policies also grant admin access.
create or replace function private.is_warden()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.has_role(array['warden', 'admin']));
$$;

revoke execute on function private.has_role(text[]) from public, anon;
revoke execute on function private.is_admin() from public, anon;
revoke execute on function private.is_warden() from public, anon;
grant execute on function private.has_role(text[]) to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_warden() to authenticated;

-- 3. Tighten protected-column trigger: ONLY admin or server/service_role can change role!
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

  if new.role is distinct from old.role and not (select private.is_admin()) then
    raise exception 'Only an admin or server process can assign or change roles';
  end if;

  if (select private.is_warden()) then
    return new;
  end if;

  if new.status is distinct from old.status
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

-- 4. Scoped RLS policies for mess_manager, accountant, and guard
-- mess_manager: meals, waste_logs, meal_responses, mess_feedback, mess complaints
create policy meals_manage_mess_manager
  on public.meals for all
  to authenticated
  using ((select private.has_role(array['mess_manager'])))
  with check ((select private.has_role(array['mess_manager'])));

create policy meal_responses_select_mess_manager
  on public.meal_responses for select
  to authenticated
  using ((select private.has_role(array['mess_manager'])));

create policy mess_feedback_select_mess_manager
  on public.mess_feedback for select
  to authenticated
  using ((select private.has_role(array['mess_manager'])));

create policy waste_logs_select_mess_manager
  on public.waste_logs for select
  to authenticated
  using ((select private.has_role(array['mess_manager'])));

create policy waste_logs_insert_mess_manager
  on public.waste_logs for insert
  to authenticated
  with check ((select private.has_role(array['mess_manager'])));

create policy waste_logs_update_mess_manager
  on public.waste_logs for update
  to authenticated
  using ((select private.has_role(array['mess_manager'])))
  with check ((select private.has_role(array['mess_manager'])));

create policy complaints_select_mess_manager
  on public.complaints for select
  to authenticated
  using (category = 'mess' and (select private.has_role(array['mess_manager'])));

-- accountant: fees, payments, receipts, payment-receipts storage
create policy fees_select_accountant
  on public.fees for select
  to authenticated
  using ((select private.has_role(array['accountant'])));

create policy fees_insert_accountant
  on public.fees for insert
  to authenticated
  with check ((select private.has_role(array['accountant'])));

create policy fees_update_accountant
  on public.fees for update
  to authenticated
  using ((select private.has_role(array['accountant'])))
  with check ((select private.has_role(array['accountant'])));

create policy payments_select_accountant
  on public.payments for select
  to authenticated
  using ((select private.has_role(array['accountant'])));

create policy payments_insert_accountant
  on public.payments for insert
  to authenticated
  with check ((select private.has_role(array['accountant'])));

create policy payments_update_accountant
  on public.payments for update
  to authenticated
  using ((select private.has_role(array['accountant'])))
  with check ((select private.has_role(array['accountant'])));

create policy receipts_select_accountant
  on public.receipts for select
  to authenticated
  using ((select private.has_role(array['accountant'])));

create policy receipts_insert_accountant
  on public.receipts for insert
  to authenticated
  with check ((select private.has_role(array['accountant'])));

create policy payment_receipts_select_accountant
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (select private.has_role(array['accountant']))
  );

create policy payment_receipts_insert_accountant
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (select private.has_role(array['accountant']))
  );

-- guard: read-only leave_applications and approved student lookup
create policy leave_applications_select_guard
  on public.leave_applications for select
  to authenticated
  using ((select private.has_role(array['guard'])));

create policy profiles_select_staff_directory
  on public.profiles for select
  to authenticated
  using (
    role = 'student'
    and status = 'approved'
    and (select private.has_role(array['mess_manager', 'guard', 'accountant']))
  );
