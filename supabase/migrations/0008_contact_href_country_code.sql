-- listing_contact_href: normalize Malaysian phone numbers for wa.me.
-- wa.me requires country code + number (60123456789), but users type local
-- form (0123456789). Prepend "60" to digits with a leading trunk "0"; numbers
-- already international pass through. Mirrors normalizePhone() in
-- lib/constants.ts (used by the SMS branch and the form).

create or replace function public.listing_contact_href(listing_id uuid)
returns text
language sql
security definer set search_path = public
stable
as $$
  select case l.contact_method
    when 'whatsapp' then
      'https://wa.me/'
      || case
        when regexp_replace(l.contact_value, '\D', '', 'g') ~ '^0'
          then '60' || regexp_replace(l.contact_value, '\D', '', 'g')
        else regexp_replace(l.contact_value, '\D', '', 'g')
      end
      || '?text='
      || 'Hi! I saw your "' || l.title || '" listing on PassIt. Is it still available?'
    when 'sms' then
      'sms:' || l.contact_value
    when 'telegram' then
      'https://t.me/' || regexp_replace(l.contact_value, '^@', '')
    when 'email' then
      'mailto:' || l.contact_value
      || '?subject=PassIt: ' || l.title
  end
  from public.listings l
  where l.id = listing_id
    and (l.status = 'available' or auth.uid() = l.owner_id);
$$;

grant execute on function public.listing_contact_href(uuid) to anon, authenticated;
