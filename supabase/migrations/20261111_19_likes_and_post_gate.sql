-- 2026-11-11 · likes were broken + posting gate becomes an owner choice
--
-- 1. handle_reaction_xp() wrote xp_events.event_type = 'like_received', a value that did not
--    exist in the xp_event_type enum. The trigger aborted the whole INSERT, so every like
--    failed with 22P02 and no one could react to a post.
-- 2. The posting/commenting gate required 5 xp (level 2) for everyone, silently blocking new
--    members. Skool lets the owner decide, and the default is everyone. The gate is now
--    communities.post_min_level (0 = everyone, 2 = level 2 and above).

alter type public.xp_event_type add value if not exists 'like_received';

alter table public.communities
  add column if not exists post_min_level integer not null default 0;

drop policy if exists "Members can create posts" on public.posts;
create policy "Members can create posts" on public.posts
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.memberships m
      where m.community_id = posts.community_id
        and m.member_id = auth.uid()
        and m.status = 'active'
    )
    and (
      coalesce((select c.post_min_level from public.communities c where c.id = posts.community_id), 0) < 2
      or coalesce((select pr.xp_total from public.profiles pr where pr.id = auth.uid()), 0) >= 5
      or exists (
        select 1 from public.communities c
        where c.id = posts.community_id and c.creator_id = auth.uid()
      )
    )
  );

drop policy if exists "Members can create comments" on public.comments;
create policy "Members can create comments" on public.comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1
      from public.posts p
      join public.memberships m on m.community_id = p.community_id
      where p.id = comments.post_id
        and m.member_id = auth.uid()
        and m.status = 'active'
    )
    and (
      coalesce((
        select c.post_min_level
        from public.posts p
        join public.communities c on c.id = p.community_id
        where p.id = comments.post_id
      ), 0) < 2
      or coalesce((select pr.xp_total from public.profiles pr where pr.id = auth.uid()), 0) >= 5
      or exists (
        select 1
        from public.posts p
        join public.communities c on c.id = p.community_id
        where p.id = comments.post_id and c.creator_id = auth.uid()
      )
    )
  );
