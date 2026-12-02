-- PassIt initial schema + RLS
-- Run via: supabase db push  (or paste into Supabase dashboard SQL editor)

-- ============ Enums ============

create type public.contact_method as enum ('whatsapp', 'sms', 'telegram', 'email');

create type public.listing_status as enum (
  'available',
  'unavailable_temp',
  'unavailable_perm',
  'stale'
);

create type public.confirmation_result as enum ('available', 'temp', 'perm');

-- ============ Profiles (milestone 2: Kah Meng) ============
-- One row per auth user; auto-created by the trigger below on first sign-in.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by signed-in users"
  on public.profiles for select
  using (auth.role() = 'authenticated');

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create a profile row on first sign-in
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ Listings (milestones 3-5: Qaiyyum + Sarah) ============

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  price_note text,                      -- free text: "free", "RM5/day", "negotiable"
  category text,                        -- stretch goal (milestone 7)
  contact_method public.contact_method not null,
  contact_value text not null,
  status public.listing_status not null default 'available',
  unavailable_until date,               -- only meaningful for unavailable_temp
  last_confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index listings_status_idx on public.listings (status);
create index listings_owner_idx on public.listings (owner_id);
create index listings_created_idx on public.listings (created_at desc);

alter table public.listings enable row level security;

-- Public read of active listings; owners always see their own (incl. stale)
create policy "Available listings are publicly readable"
  on public.listings for select
  using (
    status = 'available'
    or auth.uid() = owner_id
  );

create policy "Authenticated users can create listings"
  on public.listings for insert
  with check (auth.uid() = owner_id);

create policy "Owners can update own listings"
  on public.listings for update
  using (auth.uid() = owner_id);

create policy "Owners can delete own listings"
  on public.listings for delete
  using (auth.uid() = owner_id);

-- ============ Listing images (milestone 3: Qaiyyum) ============

create table public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  storage_path text not null,           -- path inside the "listing-images" bucket
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (listing_id, sort_order)
);

alter table public.listing_images enable row level security;

create policy "Listing images readable with the listing"
  on public.listing_images for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and (l.status = 'available' or auth.uid() = l.owner_id)
    )
  );

create policy "Owners can add images to own listings"
  on public.listing_images for insert
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and auth.uid() = l.owner_id
    )
  );

create policy "Owners can update own listing images"
  on public.listing_images for update
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and auth.uid() = l.owner_id
    )
  );

create policy "Owners can delete own listing images"
  on public.listing_images for delete
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and auth.uid() = l.owner_id
    )
  );

-- Hard cap: max 5 images per listing
create or replace function public.enforce_max_images()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.listing_images where listing_id = new.listing_id) > 5 then
    raise exception 'A listing can have at most 5 images';
  end if;
  return new;
end;
$$;

create trigger enforce_max_images_trigger
  after insert on public.listing_images
  for each row execute function public.enforce_max_images();

-- ============ Availability confirmations (milestones 5-6: Qaiyyum) ============

create table public.availability_confirmations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  confirmed_at timestamptz not null default now(),
  result public.confirmation_result not null
);

alter table public.availability_confirmations enable row level security;

create policy "Owners can read confirmations for own listings"
  on public.availability_confirmations for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and auth.uid() = l.owner_id
    )
  );

create policy "Owners can insert confirmations for own listings"
  on public.availability_confirmations for insert
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and auth.uid() = l.owner_id
    )
  );

-- ============ Stretch tables (milestone 7) ============

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

alter table public.favorites enable row level security;

create policy "Users can read own favorites"
  on public.favorites for select
  using (auth.uid() = user_id);

create policy "Users can favorite listings"
  on public.favorites for insert
  with check (auth.uid() = user_id);

create policy "Users can unfavorite listings"
  on public.favorites for delete
  using (auth.uid() = user_id);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  rater_id uuid not null references public.profiles (id) on delete cascade,
  score int not null check (score between 1 and 5),
  created_at timestamptz not null default now(),
  unique (listing_id, rater_id)
);

alter table public.ratings enable row level security;

create policy "Ratings are readable by signed-in users"
  on public.ratings for select
  using (auth.role() = 'authenticated');

create policy "Users can rate once per listing"
  on public.ratings for insert
  with check (auth.uid() = rater_id);

-- ============ Storage: listing-images bucket ============
-- Run this once; the bucket holds listing photos.

insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', true)
on conflict (id) do nothing;

-- Anyone can view images (public bucket); only signed-in users can upload,
-- but only into a folder named after their user id: listing-images/<uid>/...
create policy "Public read access to listing images"
  on storage.objects for select
  using (bucket_id = 'listing-images');

create policy "Authenticated users upload to own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'listing-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners can delete own uploads"
  on storage.objects for delete
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
