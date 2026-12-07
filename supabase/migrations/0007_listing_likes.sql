-- Listing likes: honor-system "wishlist" hearts (no transaction involved).
-- One like per user per listing; likes are public counts, owner never sees
-- who liked (only the number).

create table public.listing_likes (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (listing_id, user_id)
);

-- RLS: anyone signed in can read likes (counts are public); a user may
-- insert/delete only their own rows. Liking your own listing is blocked
-- in app logic (owner sees no heart button), not here.
alter table public.listing_likes enable row level security;

create policy "likes are readable by signed-in users"
  on public.listing_likes for select
  to authenticated
  using (true);

create policy "users like as themselves"
  on public.listing_likes for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "users unlike only their own likes"
  on public.listing_likes for delete
  to authenticated
  using (user_id = auth.uid());
