-- PassIt local seed data — local development ONLY (writes to auth.users).
-- Applied by `npx supabase db reset --local`, or on its own with:
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f supabase/seed.sql

insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at,
                        raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '272955df-5814-4acf-a75b-3e0238a10e9a',
   'authenticated', 'authenticated', 'amin.test@upm.edu.my',
   crypt('password123', gen_salt('bf')), now(), now(), now(),
   '{"full_name":"Amin Test","avatar_url":null}'::jsonb)
on conflict do nothing;

do $$
declare
  test_owner uuid;
  profile_count bigint;
  item record;
  new_listing_id uuid;
begin
  select count(*) into profile_count from public.profiles;

  if profile_count <> 1 then
    raise exception 'Expected exactly one profile; found %', profile_count;
  end if;

  select id into test_owner from public.profiles;

  if exists (
    select 1
    from public.listings
    where owner_id = test_owner
      and title in (
        'Faculty jacket (size M)',
        'Corporate shirt (size L)',
        'Phone tripod',
        'USB microphone',
        'Scientific calculator',
        'Lab coat (size M)',
        'Badminton racket',
        'Introductory biology textbook'
      )
  ) then
    raise exception 'These sample listings already exist for this profile';
  end if;

  for item in
    select * from (values
      ('Faculty jacket (size M)', 'Warm jacket in good condition.', 'shirts', 'whatsapp', '60123456789', 'available', 0, null::date, 'available'),
      ('Corporate shirt (size L)', 'White shirt for presentations or formal events.', 'shirts', 'sms', '60123456789', 'available', 1, null::date, 'available'),
      ('Phone tripod', 'Compact tripod with an adjustable phone mount.', 'gear', 'telegram', '@tripod_owner', 'available', 15, null::date, 'available'),
      ('USB microphone', 'USB microphone suitable for online presentations.', 'electronics', 'email', 'lender@example.com', 'available', 22, null::date, 'available'),
      ('Scientific calculator', 'Scientific calculator in working condition.', 'electronics', 'whatsapp', '60123456789', 'available', 0, null::date, 'available'),
      ('Lab coat (size M)', 'Clean lab coat; unavailable until the date shown.', 'other', 'email', 'lender@example.com', 'unavailable_temp', 0, current_date + 5, 'temp'),
      ('Badminton racket', 'Racket with a protective cover.', 'sports', 'sms', '60123456789', 'unavailable_perm', 0, null::date, 'perm'),
      ('Introductory biology textbook', 'Used textbook with notes in the margins.', 'books', 'telegram', '@textbook_owner', 'available', 0, null::date, 'available')
    ) as seed(title, description, category, contact_method, contact_value,
              status, days_ago, unavailable_until, confirm_result)
  loop
    insert into public.listings
      (owner_id, title, description, category, contact_method, contact_value,
       status, unavailable_until, last_confirmed_at, last_reminded_at)
    values
      (test_owner, item.title, item.description, item.category,
       item.contact_method::public.contact_method, item.contact_value,
       item.status::public.listing_status, item.unavailable_until,
       now() - make_interval(days => item.days_ago), null)
    returning id into new_listing_id;

    insert into public.availability_confirmations
      (listing_id, confirmed_at, result)
    values
      (new_listing_id, now() - make_interval(days => item.days_ago),
       item.confirm_result::public.confirmation_result);
  end loop;

  update public.listings
  set price_note = case title
    when 'Faculty jacket (size M)' then 'RM5/day'
    when 'Corporate shirt (size L)' then 'RM3/day'
    when 'Phone tripod' then 'RM5/day'
    when 'USB microphone' then 'RM10/day'
    when 'Scientific calculator' then 'RM3/day'
    when 'Lab coat (size M)' then 'RM5/day'
    when 'Badminton racket' then 'RM5/day'
    when 'Introductory biology textbook' then 'RM2/day'
  end
  where title in (
    'Faculty jacket (size M)',
    'Corporate shirt (size L)',
    'Phone tripod',
    'USB microphone',
    'Scientific calculator',
    'Lab coat (size M)',
    'Badminton racket',
    'Introductory biology textbook'
  );

  insert into public.listing_images (listing_id, storage_path, sort_order)
  select l.id, v.storage_path, 0
  from (values
    ('Faculty jacket (size M)', 'jacket.jpg'),
    ('Corporate shirt (size L)', 'corporate-shirt.jpg'),
    ('Phone tripod', 'tripod.jpg'),
    ('USB microphone', 'microphone.jpg'),
    ('Scientific calculator', 'calculator.jpg'),
    ('Introductory biology textbook', 'textbook.jpg')
  ) as v(title, storage_path)
  join public.listings l on l.title = v.title;
end $$;
