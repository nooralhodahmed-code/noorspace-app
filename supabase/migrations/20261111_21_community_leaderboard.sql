-- 2026-11-11 · community leaderboard
--
-- Reading memberships directly as a regular member only returns your own row (the SELECT
-- policy is "member_id = auth.uid() OR creator = auth.uid()"), so the leaderboard could only
-- ever show the viewer. This RPC ranks every active member server-side and is readable by
-- any signed-in user.

create or replace function public.community_leaderboard(p_community uuid, p_limit integer default 10)
returns table (member_id uuid, name text, username text, avatar_url text, points integer)
language sql
security definer
set search_path = public
as $fn$
  select m.member_id,
         coalesce(nullif(trim(p.display_name), ''), nullif(trim(p.full_name), ''), p.username, 'Member') as name,
         p.username,
         p.avatar_url,
         coalesce(p.xp_total, 0)::integer as points
  from public.memberships m
  join public.profiles p on p.id = m.member_id
  where m.community_id = p_community
    and m.status = 'active'
  order by coalesce(p.xp_total, 0) desc,
           coalesce(nullif(trim(p.display_name), ''), nullif(trim(p.full_name), ''), p.username, 'Member') asc
  limit greatest(1, least(coalesce(p_limit, 10), 100));
$fn$;

grant execute on function public.community_leaderboard(uuid, integer) to authenticated;
