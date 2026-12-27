-- Migration U3: Enable Supabase Realtime on public.notifications (RLS-filtered per signed-in user)

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

-- Allow mess_manager, guard, and accountant to receive direct/broadcast notifications too
create policy notifications_select_staff
  on public.notifications for select
  to authenticated
  using (
    (select private.has_role(array['mess_manager', 'guard', 'accountant']))
    and (
      recipient_id = (select auth.uid())
      or target_role = 'all'
    )
  );
