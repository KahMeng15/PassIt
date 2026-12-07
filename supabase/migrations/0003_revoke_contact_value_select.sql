-- Contact privacy fix: contact_value was leaking to anonymous clients.
--
-- 0001_init.sql intended to hide contact_value behind the
-- listing_contact_href RPC, but `revoke select (contact_value)` only
-- *removes a column-level grant* — it never granted one, and the default
-- table-level SELECT still covers every column. So anon/authenticated
-- clients could read raw phone numbers / handles straight from the REST API,
-- making the RPC privacy layer moot.
--
-- The correct pattern (same as profiles in 0001): revoke table-level SELECT,
-- then grant column-level SELECT for everything except contact_value.

revoke select on public.listings from anon, authenticated;

grant select (
  id, owner_id, title, description, category, price_note,
  contact_method, status, unavailable_until,
  last_confirmed_at, last_reminded_at, created_at, updated_at
) on public.listings to anon, authenticated;
