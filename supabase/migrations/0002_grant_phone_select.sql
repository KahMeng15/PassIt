-- Allow users to read their own phone number and college block for the
-- profile editor (both are registration fields the user must be able to
-- see and edit). Safe: RLS on profiles is `auth.uid() = id`, so a user can
-- only ever SELECT their own row — other users' values remain invisible.
-- No listing/profile view selects these columns, so they stay out of the UI.

grant select (phone, block) on public.profiles to authenticated;
