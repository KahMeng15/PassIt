-- Profiles must be readable by anonymous visitors: the browse feed and the
-- listing detail page render the OWNER's college via an embedded
-- profiles(college) join. With the previous authenticated-only select policy,
-- signed-out visitors got `profiles: null` on every card, so the college pin
-- silently disappeared (guarded by `ownerCollege && ...` in the UI).
-- College/name are non-sensitive; anon reads expose nothing that
-- authenticated users can't already see (the old policy was not
-- own-profile-only).
drop policy "Public profiles are viewable by signed-in users" on public.profiles;

create policy "Profiles are publicly viewable"
  on public.profiles for select
  using (true);
