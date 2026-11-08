-- 2026-11-06 · Skool-parity feed: richer default categories, video posts, polls

-- 1) Skool-style default category set for every community
insert into public.community_categories (community_id, name, emoji, position)
select c.id, v.name, v.emoji, v.position
from public.communities c
cross join (values
  ('Announcements', '📢', 0),
  ('General Discussion', '💬', 1),
  ('Wins', '🏆', 2),
  ('Spotlight', '💎', 3),
  ('Share Your Builds', '😎', 4),
  ('Hiring / For Hire', '🧰', 5),
  ('Ideas & Feedback', '💡', 6)
) as v(name, emoji, position)
on conflict (community_id, name) do nothing;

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
    (new.id, 'General Discussion', '💬', 1),
    (new.id, 'Wins', '🏆', 2),
    (new.id, 'Spotlight', '💎', 3),
    (new.id, 'Share Your Builds', '😎', 4),
    (new.id, 'Hiring / For Hire', '🧰', 5),
    (new.id, 'Ideas & Feedback', '💡', 6)
  on conflict (community_id, name) do nothing;

  return new;
end
$fn$;

-- 2) video posts
alter table public.posts add column if not exists video_url text;

-- 3) polls: options live in posts.poll, votes in poll_votes
alter table public.posts add column if not exists poll jsonb;

create table if not exists public.poll_votes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  option_id text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.poll_votes enable row level security;
grant select, insert, update, delete on public.poll_votes to authenticated;

drop policy if exists "Poll votes are public" on public.poll_votes;
create policy "Poll votes are public" on public.poll_votes
  for select to authenticated using (true);

drop policy if exists "Vote as yourself" on public.poll_votes;
create policy "Vote as yourself" on public.poll_votes
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
