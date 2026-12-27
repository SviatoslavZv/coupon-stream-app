-- supabase/migrations/20261227120000_page_texts.sql
--
-- Editorial text for pages that have no row of their own: About, Contact,
-- How we find & verify coupons, and the category pages. One row per page,
-- keyed by its address without the leading slash ("about",
-- "category/shoes"). The admin writes the texts (/admin/pages); the site only
-- reads them. Same plain-text format and FAQ shape as the store and guide
-- texts (20261222090000, 20261222100000). Which keys exist, and the tighter
-- limits per page, live in the code (lib/page-texts.ts); the database keeps
-- only the outer bounds.

begin;

create table public.page_texts (
  key text primary key
    constraint page_texts_key_format
    check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)?$'),
  -- A short lead under the page title
  intro text check (char_length(intro) <= 800),
  -- The main text, in the plain-text format (lib/plain-text.ts)
  body text check (char_length(body) <= 8000),
  faq jsonb not null default '[]'::jsonb
    check (jsonb_typeof(faq) = 'array' and jsonb_array_length(faq) <= 8),
  updated_at timestamptz not null default now()
);

create trigger update_page_texts_updated_at
  before update on public.page_texts
  for each row execute function public.update_updated_at_column();

alter table public.page_texts enable row level security;

-- Everyone reads the texts; only the admin writes them
create policy "Everyone reads page texts" on public.page_texts
  for select to anon, authenticated
  using (true);
create policy "Admin can insert page texts" on public.page_texts
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update page texts" on public.page_texts
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admin can delete page texts" on public.page_texts
  for delete to authenticated
  using ((select private.is_admin()));

commit;
