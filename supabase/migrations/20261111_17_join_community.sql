-- 2026-11-11 · join a community exactly once
--
-- Clicking "join" while already a member (for example because you are signed out and the
-- public page cannot tell) must never create a second membership row: member_count is
-- recomputed as count(*) of memberships, so a duplicate row would inflate the member count
-- and fire a second "X joined your community" notification.

-- 1. One membership per (community, member). Also the target for ON CONFLICT below.
create unique index if not exists memberships_community_member_key
  on public.memberships (community_id, member_id);

-- 2. Idempotent join. Returns the slug and whether a membership row was actually created,
--    so callers can redirect either way ("joined" vs "already a member -> open community").
create or replace function public.join_community(p_community_id uuid)
returns table (slug text, joined boolean)
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_slug text;
  v_existing_id uuid;
  v_existing_status public.membership_status;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;

  select c.slug into v_slug
  from public.communities c
  where c.id = p_community_id
    and c.is_published = true
    and c.is_deleted = false;

  if v_slug is null then
    raise exception 'community not found';
  end if;

  select m.id, m.status into v_existing_id, v_existing_status
  from public.memberships m
  where m.community_id = p_community_id
    and m.member_id = v_uid;

  if v_existing_id is not null then
    -- Already joined: re-activate if they had left, but never add a second row.
    if v_existing_status <> 'active' then
      update public.memberships set status = 'active' where id = v_existing_id;
    end if;
    return query select v_slug, false;
    return;
  end if;

  insert into public.memberships (community_id, member_id, status)
  values (p_community_id, v_uid, 'active')
  on conflict (community_id, member_id) do nothing;

  return query select v_slug, true;
end
$fn$;

grant execute on function public.join_community(uuid) to authenticated;

-- 3. Invite redemption uses the same rule, and only counts a use when someone actually joins.
create or replace function public.redeem_invite(p_token text)
returns text
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_community uuid;
  v_slug text;
  v_uid uuid := auth.uid();
  v_existing_id uuid;
  v_existing_status public.membership_status;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;

  select i.community_id, c.slug
    into v_community, v_slug
  from public.community_invites i
  join public.communities c on c.id = i.community_id
  where i.token = p_token
    and i.revoked = false
    and c.is_published = true
    and c.is_deleted = false;

  if v_community is null then
    raise exception 'invalid invite';
  end if;

  select m.id, m.status into v_existing_id, v_existing_status
  from public.memberships m
  where m.community_id = v_community
    and m.member_id = v_uid;

  if v_existing_id is not null then
    if v_existing_status <> 'active' then
      update public.memberships set status = 'active' where id = v_existing_id;
      update public.community_invites set uses = uses + 1 where token = p_token;
    end if;
    return v_slug;
  end if;

  insert into public.memberships (community_id, member_id, status)
  values (v_community, v_uid, 'active')
  on conflict (community_id, member_id) do nothing;

  update public.community_invites set uses = uses + 1 where token = p_token;

  return v_slug;
end
$fn$;

grant execute on function public.redeem_invite(text) to authenticated;

-- 4. Repair any counter that drifted while duplicates were possible.
update public.communities c
set member_count = (
  select count(*) from public.memberships m
  where m.community_id = c.id and m.status = 'active'
);

