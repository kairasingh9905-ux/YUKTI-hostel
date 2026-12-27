-- Migration: Explicit table & sequence grants for Data API roles
-- RLS policies still enforce row-level isolation on every table.
-- anon has zero grants on all public tables.
-- rate_limits is strictly server-only (service_role).

grant usage on schema public to authenticated, service_role;

-- service_role (server-only admin client & seed script)
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- authenticated (least-privilege matching RLS policies)
grant select, update on public.profiles to authenticated;

grant select, insert, update, delete on public.hostels to authenticated;
grant select, insert, update, delete on public.rooms to authenticated;
grant select, insert, update, delete on public.meals to authenticated;

grant select, insert, update on public.allocations to authenticated;
grant select, insert, update on public.room_preferences to authenticated;
grant select, insert, update on public.complaints to authenticated;
grant select, insert, update on public.documents to authenticated;
grant select, insert, update on public.fees to authenticated;
grant select, insert, update on public.payments to authenticated;
grant select, insert, update on public.meal_responses to authenticated;
grant select, insert, update on public.waste_logs to authenticated;
grant select, insert, update on public.renewals to authenticated;
grant select, insert, update on public.clearances to authenticated;

-- Append-only / submit-only tables for authenticated (no UPDATE or DELETE)
grant select, insert on public.leave_applications to authenticated;
grant select, insert on public.receipts to authenticated;
grant select, insert on public.mess_feedback to authenticated;
grant select, insert on public.notifications to authenticated;
grant select, insert on public.notification_reads to authenticated;
grant select, insert on public.audit_logs to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- Defense in depth: ensure anon & public cannot read/write rate_limits
revoke all on public.rate_limits from public, anon, authenticated;
