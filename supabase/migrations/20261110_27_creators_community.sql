-- 2026-11-10 · noOrSpacors is our "Skoolers" community
--
-- Skool puts every group creator in its own "Skoolers" group automatically. Our equivalent is
-- /noorspacors: a real, published community owned by the platform.
--   * creating a community joins its creator to noorspacors
--   * deleting the creator's last community removes them from noorspacors
--     (they own nothing, so they are not a creator any more)
-- Memberships go through the same table as any join, so member_count stays correct.

create or replace function public.auto_join_creators_community()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_hub uuid;
begin
  select id into v_hub
  from public.communities
  where slug = 'noorspacors'
    and is_deleted = false
  limit 1;

  if v_hub is null or v_hub = new.id then
    return new;
  end if;

  insert into public.memberships (community_id, member_id, status)
  values (v_hub, new.creator_id, 'active')
  on conflict (community_id, member_id) do nothing;

  return new;
end;
$fn$;

drop trigger if exists trg_auto_join_creators_community on public.communities;
create trigger trg_auto_join_creators_community
after insert on public.communities
for each row execute function public.auto_join_creators_community();

create or replace function public.leave_creators_community_when_last_group_gone()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_creator uuid;
  v_slug text;
  v_id uuid;
  v_hub uuid;
begin
  if tg_op = 'DELETE' then
    v_creator := old.creator_id;
    v_slug := old.slug;
    v_id := old.id;
  else
    v_creator := new.creator_id;
    v_slug := new.slug;
    v_id := new.id;
  end if;

  if v_slug = 'noorspacors' then
    return null;
  end if;

  if exists (
    select 1 from public.communities
    where creator_id = v_creator
      and is_deleted = false
      and id <> v_id
  ) then
    return null;
  end if;

  select id into v_hub
  from public.communities
  where slug = 'noorspacors'
    and is_deleted = false
  limit 1;

  if v_hub is not null then
    delete from public.memberships
    where community_id = v_hub
      and member_id = v_creator;
  end if;

  return null;
end;
$fn$;

drop trigger if exists trg_leave_creators_community on public.communities;
create trigger trg_leave_creators_community
after update of is_deleted on public.communities
for each row
when (new.is_deleted = true and old.is_deleted = false)
execute function public.leave_creators_community_when_last_group_gone();

drop trigger if exists trg_leave_creators_community_delete on public.communities;
create trigger trg_leave_creators_community_delete
after delete on public.communities
for each row execute function public.leave_creators_community_when_last_group_gone();

-- One-time cleanup: Elaf joined noOrSpacors but owns no community, so she is not a creator
-- and not a Skooler. Only her row is removed.
delete from public.memberships m
using public.communities hub
where hub.slug = 'noorspacors'
  and m.community_id = hub.id
  and m.member_id = '533f80cc-38a0-4fb1-9aa9-bec9ac2fcc20'
  and not exists (
    select 1 from public.communities c
    where c.creator_id = m.member_id
      and c.is_deleted = false
  );
