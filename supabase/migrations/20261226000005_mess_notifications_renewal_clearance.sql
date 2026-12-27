-- Migration 5: Meals, meal_responses, mess_feedback, waste_logs, notifications, renewals, and clearances with RLS

create table public.meals (
  id uuid primary key default gen_random_uuid(),
  meal_date date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'snacks', 'dinner')),
  menu_text text not null,
  is_available boolean not null default true,
  cutoff_at timestamptz not null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (meal_date, meal_type)
);

create index meals_date_idx on public.meals (meal_date desc);

create trigger meals_set_updated_at
  before update on public.meals
  for each row execute function private.set_updated_at();

alter table public.meals enable row level security;

create policy meals_select_approved
  on public.meals for select
  to authenticated
  using ((select private.is_approved_student()) or (select private.is_warden()));

create policy meals_write_warden
  on public.meals for all
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

create table public.meal_responses (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  will_eat boolean not null,
  updated_at timestamptz not null default now(),
  unique (meal_id, student_id)
);

create index meal_responses_meal_eat_idx on public.meal_responses (meal_id, will_eat);
create index meal_responses_student_idx on public.meal_responses (student_id);

alter table public.meal_responses enable row level security;

create policy meal_responses_select_own
  on public.meal_responses for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy meal_responses_insert_own_before_cutoff
  on public.meal_responses for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and (select private.is_approved_student())
    and exists (
      select 1 from public.meals m
      where m.id = meal_id and now() < m.cutoff_at
    )
  );

create policy meal_responses_update_own_before_cutoff
  on public.meal_responses for update
  to authenticated
  using (
    student_id = (select auth.uid())
    and (select private.is_approved_student())
    and exists (
      select 1 from public.meals m
      where m.id = meal_id and now() < m.cutoff_at
    )
  )
  with check (
    student_id = (select auth.uid())
    and exists (
      select 1 from public.meals m
      where m.id = meal_id and now() < m.cutoff_at
    )
  );

create policy meal_responses_select_warden
  on public.meal_responses for select
  to authenticated
  using ((select private.is_warden()));

create table public.mess_feedback (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (meal_id, student_id)
);

create index mess_feedback_meal_idx on public.mess_feedback (meal_id);
create index mess_feedback_student_idx on public.mess_feedback (student_id);

alter table public.mess_feedback enable row level security;

create policy mess_feedback_select_own
  on public.mess_feedback for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy mess_feedback_insert_own
  on public.mess_feedback for insert
  to authenticated
  with check (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy mess_feedback_select_warden
  on public.mess_feedback for select
  to authenticated
  using ((select private.is_warden()));

create table public.waste_logs (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals (id) on delete cascade,
  wasted_kg numeric(8, 2) not null check (wasted_kg >= 0),
  notes text,
  logged_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create index waste_logs_meal_idx on public.waste_logs (meal_id);

alter table public.waste_logs enable row level security;

create policy waste_logs_select_approved
  on public.waste_logs for select
  to authenticated
  using ((select private.is_approved_student()) or (select private.is_warden()));

create policy waste_logs_insert_warden
  on public.waste_logs for insert
  to authenticated
  with check ((select private.is_warden()));

create policy waste_logs_update_warden
  on public.waste_logs for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

-- Notifications & per-user read tracking
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.profiles (id) on delete cascade,
  target_role text not null default 'student' check (target_role in ('student', 'warden', 'all', 'direct')),
  title text not null,
  body text not null,
  category text not null default 'general',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index notifications_recipient_created_idx on public.notifications (recipient_id, created_at desc);
create index notifications_target_created_idx on public.notifications (target_role, created_at desc);

alter table public.notifications enable row level security;

create policy notifications_select_student
  on public.notifications for select
  to authenticated
  using (
    (select private.is_approved_student())
    and (
      recipient_id = (select auth.uid())
      or target_role in ('student', 'all')
    )
  );

create policy notifications_select_warden
  on public.notifications for select
  to authenticated
  using ((select private.is_warden()));

create policy notifications_insert_warden
  on public.notifications for insert
  to authenticated
  with check ((select private.is_warden()));

create table public.notification_reads (
  notification_id uuid not null references public.notifications (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notification_id, user_id)
);

create index notification_reads_user_idx on public.notification_reads (user_id);

alter table public.notification_reads enable row level security;

create policy notification_reads_select_own
  on public.notification_reads for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy notification_reads_insert_own
  on public.notification_reads for insert
  to authenticated
  with check (user_id = (select auth.uid()));

-- Renewals & final clearances
create table public.renewals (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  academic_year text not null,
  semester smallint not null check (semester between 1 and 12),
  preferred_hostel_id uuid references public.hostels (id),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  warden_note text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index renewals_student_year_idx on public.renewals (student_id, academic_year);
create index renewals_status_idx on public.renewals (status);

create trigger renewals_set_updated_at
  before update on public.renewals
  for each row execute function private.set_updated_at();

alter table public.renewals enable row level security;

create policy renewals_select_own
  on public.renewals for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy renewals_insert_own
  on public.renewals for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'pending'
    and (select private.is_approved_student())
  );

create policy renewals_select_warden
  on public.renewals for select
  to authenticated
  using ((select private.is_warden()));

create policy renewals_update_warden
  on public.renewals for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));

create table public.clearances (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  academic_year text not null,
  reason text not null,
  dues_cleared boolean not null default false,
  room_inspected boolean not null default false,
  keys_returned boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  warden_note text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clearances_student_created_idx on public.clearances (student_id, created_at desc);
create index clearances_status_idx on public.clearances (status);

create trigger clearances_set_updated_at
  before update on public.clearances
  for each row execute function private.set_updated_at();

alter table public.clearances enable row level security;

create policy clearances_select_own
  on public.clearances for select
  to authenticated
  using (student_id = (select auth.uid()) and (select private.is_approved_student()));

create policy clearances_insert_own
  on public.clearances for insert
  to authenticated
  with check (
    student_id = (select auth.uid())
    and status = 'pending'
    and dues_cleared = false
    and room_inspected = false
    and keys_returned = false
    and (select private.is_approved_student())
  );

create policy clearances_select_warden
  on public.clearances for select
  to authenticated
  using ((select private.is_warden()));

create policy clearances_update_warden
  on public.clearances for update
  to authenticated
  using ((select private.is_warden()))
  with check ((select private.is_warden()));
