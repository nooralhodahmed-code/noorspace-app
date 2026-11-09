-- 2026-11-11 · start a conversation server-side
--
-- Creating a conversation from the browser failed with 42501: the conversation row and the
-- two participant rows have to be written together, and the participant policy for the other
-- person cannot pass before your own row exists. This RPC does it atomically as the definer,
-- checks the messaging rules first, and reuses an existing 1:1 thread.
--
-- It also fixes a hole: conversations used to be created with community_id = null, which made
-- the community's member-to-member chat switch irrelevant.

create or replace function public.start_conversation(p_other uuid, p_community uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_community uuid := p_community;
  v_existing uuid;
  v_new uuid;
  v_allow_dms boolean;
  v_member_chat boolean;
  v_creator uuid;
  v_is_admin boolean;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;
  if p_other is null or p_other = v_uid then
    raise exception 'invalid recipient';
  end if;

  -- Fall back to a community the two people share when the caller did not pass one.
  if v_community is null then
    select m1.community_id into v_community
    from public.memberships m1
    join public.memberships m2 on m2.community_id = m1.community_id
    where m1.member_id = v_uid and m2.member_id = p_other
      and m1.status = 'active' and m2.status = 'active'
    limit 1;
  end if;

  select coalesce(pr.allow_dms, true) into v_allow_dms from public.profiles pr where pr.id = p_other;
  v_is_admin := false;

  if v_community is not null then
    select cm.allow_member_chat, cm.creator_id into v_member_chat, v_creator
    from public.communities cm where cm.id = v_community;

    v_is_admin := (v_creator = v_uid) or exists (
      select 1 from public.memberships m
      where m.community_id = v_community
        and m.member_id = v_uid
        and m.status = 'active'
        and m.role in ('owner', 'admin')
    );

    if not v_is_admin and not coalesce(v_member_chat, true) then
      raise exception 'member chat is turned off in this community';
    end if;
  end if;

  if not v_is_admin and v_allow_dms is false then
    raise exception 'this member does not accept messages';
  end if;

  -- Reuse the existing 1:1 thread when there is one.
  select c.id into v_existing
  from public.conversations c
  join public.conversation_participants p1 on p1.conversation_id = c.id and p1.user_id = v_uid
  join public.conversation_participants p2 on p2.conversation_id = c.id and p2.user_id = p_other
  where c.community_id is not distinct from v_community
  limit 1;

  if v_existing is not null then
    return v_existing;
  end if;

  insert into public.conversations (community_id) values (v_community) returning id into v_new;

  insert into public.conversation_participants (conversation_id, user_id)
  values (v_new, v_uid), (v_new, p_other);

  return v_new;
end
$fn$;

grant execute on function public.start_conversation(uuid, uuid) to authenticated;
