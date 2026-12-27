-- Migration 2: Hostels, rooms, profile FKs, allocations, and room_preferences with RLS

create table public.hostels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  gender_type text check (gender_type is null or gender_type in ('boys', 'girls', 'coed')),
  total_floors smallint not null check (total_floors > 0),
  created_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  hostel_id uuid not null references public.hostels (id) on delete cascade,
  room_number text not null,
  floor smallint not null check (floor >= 0),
  capacity smallint not null check (capacity > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (hostel_id, room_number)
);

create index rooms_hostel_active_idx on public.rooms (hostel_id, is_active);

alter table public.profiles
  add constraint profiles_hostel_id_fkey foreign key (hostel_id) references public.hostels (id),
  add constraint profiles_room_id_fkey foreign key (room_id) references public.rooms (id);

-- Active & historical room allocations
create table public.allocations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  hostel_id uuid not null references public.hostels (id),
  room_id uuid not null references public.rooms (id),
  academic_year text not null,
  semester smallint check (semester is null or semester between 1 and 12),
  allocated_from date not null default current_date,
  allocated_to date check (allocated_to is null or allocated_to >= allocated_from),
  is_active boolean not null default true,
  allocated_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index allocations_one_active_per_student_idx
  on public.allocations (student_id)
  where is_active = true;
create index allocations_student_active_idx on public.allocations (student_id, is_active);
create index allocations_room_active_idx on public.allocations (room_id, is_active);
create index allocations_hostel_idx on public.allocations (hostel_id);

create trigger allocations_set_updated_at
  before update on public.allocations
  for each row execute function private.set_updated_at();

create table public.room_preferences (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  preferred_hostel_id uuid references public.hostels (id),
  preferred_room_type text,
  preferred_roommate_roll text,
  preferred_roommate_id uuid references public.profiles (id),
  notes text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  warden_note text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index room_preferences_student_created_idx on public.room_preferences (student_id, created_at desc);
create index room_preferences_status_idx on public.room_preferences (status);
create index room_preferences_preferred_hostel_idx on public.room_preferences (preferred_hostel_id);

create trigger room_preferences_set_updated_at
  before update on public.room_preferences
  for each row execute function private.set_updated_at();

-- RLS: hostels
alter table public.hostels enable row level security;

create policy hostels_select_approved
  on public.hostels for select
  to authenticated
  using ((select private.is_approved_student()) or (select private.is_warden()));

create policy hostels_write_warden
  on public.hostels for all
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

-- RLS: rooms
alter table public.rooms enable row level security;

create policy rooms_select_approved_student
  on public.rooms for select
  to authenticated
  using (is_active = true and (select private.is_approved_student()));

create policy rooms_select_warden
  on public.rooms for select
  to authenticated
  using ((select private.is_warden()));

create policy rooms_write_warden
  on public.rooms for all
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

-- RLS: allocations
alter table public.allocations enable row level security;

create policy allocations_select_own
  on public.allocations for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy allocations_select_warden
  on public.allocations for select
  to authenticated
  using ((select private.is_warden()));

create policy allocations_insert_warden
  on public.allocations for insert
  to authenticated
  with check ((select private.is_warden()));

create policy allocations_update_warden
  on public.allocations for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

-- RLS: room_preferences
alter table public.room_preferences enable row level security;

create policy room_preferences_select_own
  on public.room_preferences for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy room_preferences_insert_own
  on public.room_preferences for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'pending'
    and (select private.is_approved_student())
  );

create policy room_preferences_select_warden
  on public.room_preferences for select
  to authenticated
  using ((select private.is_warden()));

create policy room_preferences_update_warden
  on public.room_preferences for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));
