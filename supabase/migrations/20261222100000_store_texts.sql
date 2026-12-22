-- supabase/migrations/20261222100000_store_texts.sql
-- Own text for store pages: "About <Store>" and up to two questions written for
-- this store, shown before the shared FAQ every store page has (getStoreFaq).
-- Same format and rules as the guide texts (20261222090000_guide_texts.sql):
-- about is plain text up to 1200 characters, faq an array of
-- {"question", "answer"}. Both optional: stores without them look as before.
--
-- Rights: stores has table-level grants (select for everyone, writes for the
-- admin through RLS), so the new columns need no extra grant.

begin;

alter table public.stores
  add column about text
    check (char_length(about) <= 1200),
  add column faq jsonb not null default '[]'::jsonb
    check (jsonb_typeof(faq) = 'array' and jsonb_array_length(faq) <= 2);

commit;
