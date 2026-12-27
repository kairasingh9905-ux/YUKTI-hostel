-- Migration 8: Optional attachment metadata on submit-only leave_applications
-- Remains strictly submit-only: no status, approval, rejection, update, or delete columns/policies.

alter table public.leave_applications
  add column if not exists attachment_path text unique,
  add column if not exists attachment_name text,
  add column if not exists attachment_mime text
    check (attachment_mime is null or attachment_mime in ('application/pdf', 'image/jpeg', 'image/png')),
  add column if not exists attachment_size integer
    check (attachment_size is null or (attachment_size > 0 and attachment_size <= 5242880));
