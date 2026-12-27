-- Covering indexes for foreign keys flagged by Supabase performance advisors

create index if not exists allocations_allocated_by_idx on public.allocations (allocated_by);
create index if not exists clearances_reviewed_by_idx on public.clearances (reviewed_by);
create index if not exists complaints_resolved_by_idx on public.complaints (resolved_by);
create index if not exists documents_verified_by_idx on public.documents (verified_by);
create index if not exists fees_created_by_idx on public.fees (created_by);
create index if not exists meals_created_by_idx on public.meals (created_by);
create index if not exists notifications_created_by_idx on public.notifications (created_by);
create index if not exists payments_recorded_by_idx on public.payments (recorded_by);
create index if not exists profiles_approved_by_idx on public.profiles (approved_by);
create index if not exists receipts_issued_by_idx on public.receipts (issued_by);
create index if not exists renewals_preferred_hostel_id_idx on public.renewals (preferred_hostel_id);
create index if not exists renewals_reviewed_by_idx on public.renewals (reviewed_by);
create index if not exists room_preferences_preferred_roommate_id_idx on public.room_preferences (preferred_roommate_id);
create index if not exists room_preferences_reviewed_by_idx on public.room_preferences (reviewed_by);
create index if not exists waste_logs_logged_by_idx on public.waste_logs (logged_by);
