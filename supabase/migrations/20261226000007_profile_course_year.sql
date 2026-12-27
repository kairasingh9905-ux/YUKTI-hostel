-- Migration 7: Add course and year columns to profiles and capture them in handle_new_user()

alter table public.profiles
  add column if not exists course text,
  add column if not exists year smallint check (year is null or year between 1 and 6);

-- Still strictly hardcodes role = 'student' and status = 'pending', ignoring client role/status.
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
  v_course text;
  v_branch text;
  v_year_text text;
  v_year smallint;
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
  v_roll := nullif(upper(trim(coalesce(new.raw_user_meta_data ->> 'roll_number', ''))), '');
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');
  v_course := nullif(trim(coalesce(new.raw_user_meta_data ->> 'course', '')), '');
  v_branch := nullif(trim(coalesce(new.raw_user_meta_data ->> 'branch', '')), '');
  v_year_text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'year', '')), '');

  if v_year_text ~ '^[1-6]$' then
    v_year := v_year_text::smallint;
  else
    v_year := null;
  end if;

  insert into public.profiles (
    id, role, status, full_name, email, roll_number, phone, course, branch, year
  )
  values (
    new.id, 'student', 'pending', v_full_name, lower(new.email), v_roll, v_phone, v_course, v_branch, v_year
  );

  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;
