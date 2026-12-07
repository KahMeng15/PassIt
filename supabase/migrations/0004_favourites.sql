-- Favourites: each signed-in user can like a listing; likes are persisted per
-- user and visible on their profile. A public aggregate count is exposed via
-- an RPC so the raw favourites rows stay private (only owner reads own rows).

create table public.favourites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index favourites_listing_idx on public.favourites (listing_id);

alter table public.favourites enable row level security;

-- A user reads and manages only their own favourite rows.
create policy "Users can read own favourites"
  on public.favourites for select
  using (auth.uid() = user_id);

create policy "Users can insert own favourites"
  on public.favourites for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own favourites"
  on public.favourites for delete
  using (auth.uid() = user_id);

-- No update policy: favourites are immutable; unlike = delete + re-insert.

-- Public like count for a listing. The table itself is private to each user's
-- own rows, so clients fetch the aggregate through this security-definer RPC.
create or replace function public.listing_like_count(listing_id uuid)
returns int
language sql
stable
security definer set search_path = public
as $$
  select count(*)::int from public.favourites where favourites.listing_id = listing_id;
$$;

grant execute on function public.listing_like_count(uuid) to anon, authenticated;

-- Batch counts for a set of listings (home feed cards). Returns rows of
-- (listing_id, like_count) for only the ids passed in.
create or replace function public.listing_like_counts(listing_ids uuid[])
returns table (listing_id uuid, like_count int)
language sql
stable
security definer set search_path = public
as $$
  select f.listing_id, count(*)::int
  from public.favourites f
  where f.listing_id = any (listing_ids)
  group by f.listing_id;
$$;

grant execute on function public.listing_like_counts(uuid[]) to anon, authenticated;
