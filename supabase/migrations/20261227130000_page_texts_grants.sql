-- supabase/migrations/20261227130000_page_texts_grants.sql
--
-- Table rights for public.page_texts (20261227120000). This project grants
-- every table explicitly (like guides, guide_items, brands); without these
-- the RLS policies never get a chance: "permission denied for table".
-- Visitors read; the signed-in admin writes (RLS limits it to the admin);
-- the server's secret key may do both.

begin;

grant select on public.page_texts to anon;
grant select, insert, update, delete on public.page_texts to authenticated;
grant select, insert, update, delete on public.page_texts to service_role;

commit;