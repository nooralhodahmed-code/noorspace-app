-- 2026-11-06 · post categories (Skool-style pills + composer category picker)
-- Community owners get two seeded categories; posts gain category_id.

create table if not exists public.community_categories (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  name text not null,
  emoji text,
  position int not null default 0,
  created_at timestamptz not null default now(),
  unique (community_id, name)
);

alter table public.community_categories enable row level security;
grant select on public.community_categories to anon, authenticated;
grant insert, update, delete on public.community_categories to authenticated;

drop policy if exists "Categories are public" on public.community_categories;
create policy "Categories are public" on public.community_categories
  for select to anon, authenticated using (true);

drop policy if exists "Owner manages categories" on public.community_categories;
create policy "Owner manages categories" on public.community_categories
  for all to authenticated
  using (exists (
    select 1 from public.communities c
    where c.id = community_categories.community_id and c.creator_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.communities c
    where c.id = community_categories.community_id and c.creator_id = auth.uid()
  ));

alter table public.posts
  add column if not exists category_id uuid references public.community_categories(id) on delete set null;

create index if not exists posts_category_idx on public.posts (category_id);

-- seed two sensible defaults for every new community
create or replace function public.seed_default_categories()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  insert into public.community_categories (community_id, name, emoji, position)
  values
    (new.id, 'Announcements', '📢', 0),
    (new.id, 'General Discussion', '💬', 1)
  on conflict (community_id, name) do nothing;

  return new;
end
$fn$;

drop trigger if exists trg_seed_default_categories on public.communities;
create trigger trg_seed_default_categories
  after insert on public.communities
  for each row execute function public.seed_default_categories();

-- backfill communities that predate this migration
insert into public.community_categories (community_id, name, emoji, position)
select c.id, 'Announcements', '📢', 0 from public.communities c
on conflict (community_id, name) do nothing;

insert into public.community_categories (community_id, name, emoji, position)
select c.id, 'General Discussion', '💬', 1 from public.communities c
on conflict (community_id, name) do nothing;

-- existing posts belong to the community's announcements feed
update public.posts p
set category_id = cc.id
from public.community_categories cc
where cc.community_id = p.community_id
  and cc.name = 'Announcements'
  and p.category_id is null;
