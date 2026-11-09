-- 2026-11-10 · post follows (the bell on a post) + real comment notifications
-- The bell is only shipped because it does something: it writes a row here and
-- the trigger below turns that row into real in-app notifications.

create table if not exists public.post_follows (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists post_follows_user_idx on public.post_follows (user_id);

alter table public.post_follows enable row level security;

drop policy if exists "Follow read own" on public.post_follows;
create policy "Follow read own" on public.post_follows
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "Follow insert own" on public.post_follows;
create policy "Follow insert own" on public.post_follows
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "Follow delete own" on public.post_follows;
create policy "Follow delete own" on public.post_follows
  for delete to authenticated using (user_id = auth.uid());

-- Notify everyone following the post when a new comment lands.
-- The post author is NOT handled here: the pre-existing notify_new_comment
-- trigger already inserts "commented on your post: …" for the author.
create or replace function public.notify_new_post_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_author uuid;
  v_slug text;
begin
  if new.post_id is null then
    return new;
  end if;

  select p.author_id, c.slug
    into v_author, v_slug
  from public.posts p
  left join public.communities c on c.id = p.community_id
  where p.id = new.post_id;

  insert into public.notifications (user_id, actor_id, type, title, body, link)
  select
    pf.user_id,
    new.author_id,
    'comment',
    'commented on a post you follow',
    left(coalesce(new.content, ''), 140),
    '/' || coalesce(v_slug, '') || '/' || new.post_id
  from public.post_follows pf
  where pf.post_id = new.post_id
    and pf.user_id <> new.author_id
    and pf.user_id <> coalesce(v_author, '00000000-0000-0000-0000-000000000000'::uuid);

  return new;
end
$fn$;

drop trigger if exists trg_notify_new_post_comment on public.comments;
create trigger trg_notify_new_post_comment
  after insert on public.comments
  for each row execute function public.notify_new_post_comment();
