-- Moving a guide item becomes one operation inside the database.
--
-- Before: a move was up to one UPDATE request per item, each its own transaction.
-- Two quick moves could mix, a failure halfway left the order half changed, and
-- items with the same sort_order could not be swapped at all.
--
-- Now move_guide_item() locks the guide's items, puts the item at the position
-- and renumbers the whole guide 0, 10, 20… (SORT_ORDER_STEP in
-- lib/constants/guides.ts) in a single UPDATE: all or nothing, one move at a time,
-- and equal numbers disappear. Only rows whose number really changes are written.
--
-- p_position: the new place, 1 = first; out of range is clamped to the guide.
-- p_delta: instead of a place, a step from where the item really is now
-- (-1 = up, +1 = down), so the arrows never depend on a stale page.
-- Returns the place the item ended up at.

begin;

create or replace function public.move_guide_item(
  p_item_id uuid,
  p_position integer default null,
  p_delta integer default null
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_guide_id uuid;
  v_count integer;
  v_current integer;
  v_target integer;
  v_expected integer;
  v_written integer;
begin
  if (p_position is null) = (p_delta is null) then
    raise exception 'Give either a position or a step' using errcode = '22023';
  end if;

  select guide_id into v_guide_id
  from public.guide_items
  where id = p_item_id;
  if v_guide_id is null then
    raise exception 'Guide item not found' using errcode = 'P0002';
  end if;

  -- One move per guide at a time: a second move waits here until the first commits
  perform 1
  from public.guide_items
  where guide_id = v_guide_id
  order by id
  for update;

  select count(*) into v_count
  from public.guide_items
  where guide_id = v_guide_id;

  -- Where the item is now, in the order the site shows: sort_order, then id
  select ranked.place into v_current
  from (
    select id, row_number() over (order by sort_order, id) as place
    from public.guide_items
    where guide_id = v_guide_id
  ) as ranked
  where ranked.id = p_item_id;

  v_target := least(greatest(coalesce(p_position, v_current + p_delta), 1), v_count);

  -- One statement plans the new numbers, writes only the changed ones and counts both
  with others as (
    select id, row_number() over (order by sort_order, id) as place
    from public.guide_items
    where guide_id = v_guide_id and id <> p_item_id
  ),
  places as (
    select id,
           ((case when place < v_target then place else place + 1 end) - 1) * 10 as sort_order
    from others
    union all
    select p_item_id, (v_target - 1) * 10
  ),
  changed as (
    select places.id, places.sort_order
    from places
    join public.guide_items as items on items.id = places.id
    where items.sort_order is distinct from places.sort_order
  ),
  written as (
    update public.guide_items as items
    set sort_order = changed.sort_order
    from changed
    where items.id = changed.id
    returning items.id
  )
  select (select count(*) from changed), (select count(*) from written)
  into v_expected, v_written;

  -- Row Level Security hides rows silently: fewer writes than planned means "not allowed"
  if v_written <> v_expected then
    raise exception 'Not allowed to reorder this guide' using errcode = '42501';
  end if;

  return v_target;
end;
$$;

-- Only the signed-in admin calls it; RLS on guide_items still decides what it may change
revoke execute on function public.move_guide_item(uuid, integer, integer) from public, anon;
grant execute on function public.move_guide_item(uuid, integer, integer) to authenticated;

-- The guide's date changes once per operation, not once per changed item. Inside one
-- transaction now() never changes, so after the first write the condition is false
-- and the rest of the rows write nothing.
create or replace function public.touch_guide_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' then
    update public.guides set updated_at = now()
    where id = old.guide_id and updated_at is distinct from now();
  end if;

  if tg_op <> 'DELETE' then
    update public.guides set updated_at = now()
    where id = new.guide_id and updated_at is distinct from now();
  end if;

  return null;
end;
$$;

commit;
