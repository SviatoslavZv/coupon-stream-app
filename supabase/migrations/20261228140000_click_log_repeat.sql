-- supabase/migrations/20261228140000_click_log_repeat.sql
--
-- A sixth click verdict, 'repeat': a person's second press on the same coupon,
-- link or banner within 10 minutes (lib/click-repeat.ts). It still reaches the
-- store, but adds no coupon use and is not one more person on the clicks tile
-- (28.12: one press in a private window left two rows 0.9 s apart).
-- click_log_summary() needs no change: it groups by verdict.

begin;

alter table public.click_log
  drop constraint if exists click_log_verdict_check;

alter table public.click_log
  add constraint click_log_verdict_check
  check (
    verdict in ('human', 'bot', 'not-from-page', 'no-fetch-site', 'admin', 'repeat')
  );

commit;
