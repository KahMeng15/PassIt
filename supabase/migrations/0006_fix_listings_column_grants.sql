-- Fix: 0003's column-level grant ran before last_reminded_at existed (it was
-- added later, in what is now 0005), so Postgres skipped that column in the
-- GRANT. select "*" then fails with "permission denied for table listings",
-- which emptied the home feed. Re-grant now that the column exists.

grant select (
  id, owner_id, title, description, category, price_note,
  contact_method, status, unavailable_until,
  last_confirmed_at, last_reminded_at, created_at, updated_at
) on public.listings to anon, authenticated;
