-- 2026-11-11 · member-only pages + creator-controlled joining
--
-- 1. A membership can now be "pending": the creator decides whether joining is automatic
--    or has to be approved.
-- 2. The creator's choice lives on communities.join_mode ('auto' | 'approval').
-- 3. Users can no longer insert their own membership row: joining always goes through
--    join_community(), which respects join_mode.

alter type public.membership_status add value if not exists 'pending';

alter table public.communities
  add column if not exists join_mode text not null default 'auto';

alter table public.communities drop constraint if exists communities_join_mode_check;
alter table public.communities
  add constraint communities_join_mode_check check (join_mode in ('auto', 'approval'));

-- Joining. Returns the slug, whether a new row was created, and the resulting status:
-- 'active' (joined) or 'pending' (waiting for the creator).
drop function if exists public.join_community(uuid);

create or replace function public.join_community(p_community_id uuid)
returns table (slug text, joined boolean, joined_status text)
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_slug text;
  v_mode text;
  v_id uuid;
  v_status public.membership_status;
  v_new_status public.membership_status;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;

  select c.slug, c.join_mode into v_slug, v_mode
  from public.communities c
  where c.id = p_community_id
    and c.is_published = true
    and c.is_deleted = false;

  if v_slug is null then
    raise exception 'community not found';
  end if;

  select m.id, m.status into v_id, v_status
  from public.memberships m
  where m.community_id = p_community_id
    and m.member_id = v_uid;

  -- Already in: never touch the row, so member_count stays correct.
  if v_id is not null and v_status in ('active', 'pending', 'banned') then
    return query select v_slug, false, v_status::text;
    return;
  end if;

  v_new_status := case when v_mode = 'approval' then 'pending' else 'active' end;

  if v_id is not null then
    -- cancelled / expired: re-use the existing row instead of adding a second one.
    update public.memberships set status = v_new_status where id = v_id;
    return query select v_slug, true, v_new_status::text;
    return;
  end if;

  insert into public.memberships (community_id, member_id, status)
  values (p_community_id, v_uid, v_new_status)
  on conflict (community_id, member_id) do nothing;

  return query select v_slug, true, v_new_status::text;
end
$fn$;

grant execute on function public.join_community(uuid) to authenticated;

-- The creator approves or declines a pending request. Declining deletes the row so the
-- person can ask again later.
create or replace function public.respond_join_request(p_membership_id uuid, p_approve boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_community uuid;
  v_creator uuid;
  v_status public.membership_status;
begin
  select m.community_id, m.status into v_community, v_status
  from public.memberships m
  where m.id = p_membership_id;

  if v_community is null then
    raise exception 'request not found';
  end if;

  select c.creator_id into v_creator from public.communities c where c.id = v_community;
  if v_creator is distinct from auth.uid() then
    raise exception 'not allowed';
  end if;

  if v_status <> 'pending' then
    return false;
  end if;

  if p_approve then
    update public.memberships set status = 'active' where id = p_membership_id;
  else
    delete from public.memberships where id = p_membership_id;
  end if;

  return true;
end
$fn$;

grant execute on function public.respond_join_request(uuid, boolean) to authenticated;

-- Requests notify the creator differently from a plain join.
create or replace function public.notify_member_joined()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_creator uuid;
  v_slug text;
  v_name text;
begin
  select creator_id, slug into v_creator, v_slug from public.communities where id = new.community_id;
  select coalesce(display_name, full_name, username, 'Someone') into v_name
  from public.profiles where id = new.member_id;

  if v_creator is not null and v_creator <> new.member_id then
    if new.status = 'active' then
      insert into public.notifications (user_id, actor_id, type, title, body, link)
      values (v_creator, new.member_id, 'join', v_name || ' joined your community', null, '/' || v_slug);
    elsif new.status = 'pending' then
      insert into public.notifications (user_id, actor_id, type, title, body, link)
      values (v_creator, new.member_id, 'join', v_name || ' wants to join your community', null, '/' || v_slug || '/-/members?tab=requests');
    end if;
  end if;

  return new;
end
$fn$;

-- Joining must go through join_community() (which honours join_mode), so a member can no
-- longer write their own active row straight into the table.
drop policy if exists "Users can insert own memberships" on public.memberships;
