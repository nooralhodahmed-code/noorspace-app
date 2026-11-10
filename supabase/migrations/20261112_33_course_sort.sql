-- Manual course order: Skool's owner card menu has Move left / Move right,
-- which just swaps the neighbour indexes.
alter table public.courses add column if not exists sort_index integer;

with ranked as (
  select id,
         row_number() over (partition by community_id order by created_at, id) - 1 as position
  from public.courses
)
update public.courses c
set sort_index = ranked.position
from ranked
where ranked.id = c.id
  and c.sort_index is null;

create index if not exists courses_sort_idx
  on public.courses (community_id, sort_index nulls last, created_at);
