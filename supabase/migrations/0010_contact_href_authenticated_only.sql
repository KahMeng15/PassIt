-- Gate the contact deep-link RPC to authenticated users.
--
-- The listing detail page now shows a "Sign in to contact" button instead of
-- the contact link for signed-out visitors (privacy: an anonymous visitor
-- shouldn't be able to reach a lender's WhatsApp/Telegram/email). The RPC
-- previously granted execute to anon, which let anyone scrape every lender's
-- contact deep link by calling it with listing ids — revoke that grant so
-- the UI gate is backed by the schema.

revoke execute on function public.listing_contact_href(uuid) from anon;

grant execute on function public.listing_contact_href(uuid) to authenticated;
