-- Availability reminder fix: last_confirmed_at must reflect the lender's own
-- confirmations only. Reminder delivery is tracked separately in
-- last_reminded_at so the daily cron does not re-email (or silently reset
-- the confirmation clock) every day.

alter table public.listings
  add column if not exists last_reminded_at timestamptz;
