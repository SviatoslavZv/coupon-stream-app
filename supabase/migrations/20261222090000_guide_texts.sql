-- supabase/migrations/20261222090000_guide_texts.sql
-- Own text for guide pages: a "How to choose" block and a short FAQ, shown under
-- the products. Search engines need text that is unique to the page; the intro
-- alone is too short. Both columns are optional: old guides stay as they are.
--
-- how_to_choose: plain text, no HTML. Paragraphs are separated by an empty line,
-- a line starting with "### " is a subheading, lines starting with "- " are a
-- list (lib/plain-text.ts). Up to 3000 characters.
-- faq: an array of {"question": "...", "answer": "..."}, at most 5 pairs.
-- The form checks each pair (lib/schemas/faq.ts); the database only makes sure
-- the column always holds an array of a sane size.
--
-- Rights: guides has table-level grants (select for everyone, writes for the
-- admin through RLS), so the new columns are covered with no extra grant.

begin;

alter table public.guides
  add column how_to_choose text
    check (char_length(how_to_choose) <= 3000),
  add column faq jsonb not null default '[]'::jsonb
    check (jsonb_typeof(faq) = 'array' and jsonb_array_length(faq) <= 5);

commit;
