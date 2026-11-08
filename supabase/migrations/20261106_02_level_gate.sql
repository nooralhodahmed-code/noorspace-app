-- 2026-11-06 · server-side level gate (level 2 = 5 xp) for posting & commenting
-- Community owners bypass the gate so they can always publish announcements.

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
      coalesce((select pr.xp_total from public.profiles pr where pr.id = auth.uid()), 0) >= 5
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
    and (
      coalesce((select pr.xp_total from public.profiles pr where pr.id = auth.uid()), 0) >= 5
      or exists (
        select 1 from public.posts p
        join public.communities c on c.id = p.community_id
        where p.id = comments.post_id and c.creator_id = auth.uid()
      )
    )
  );

-- dead table cleanup: nothing referenced course_enrollments and it held 0 rows
drop table if exists public.course_enrollments cascade;
