-- 2026-11-13 · per-community chat switch
--
-- Settings → Chat lets a person turn chat on/off for each community they are in, stored as
-- notification_prefs.prefs.chat for that (user, community) pair. This extends the existing
-- can_send_in_conversation gate so a message is rejected when the recipient switched chat off
-- for the community the conversation belongs to. Owners and admins keep their override.
create or replace function public.can_send_in_conversation(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select case
    when auth.uid() is null then false
    -- community creator can always message
    when exists (
      select 1
      from public.conversations c
      join public.communities cm on cm.id = c.community_id
      where c.id = p_conversation and cm.creator_id = auth.uid()
    ) then true
    -- community admins can always message
    when exists (
      select 1
      from public.conversations c
      join public.memberships m on m.community_id = c.community_id
      where c.id = p_conversation
        and m.member_id = auth.uid()
        and m.status = 'active'
        and m.role in ('owner', 'admin')
    ) then true
    -- member-to-member: the community has to allow it, the recipient has to accept DMs, and they
    -- must not have switched chat off for this community
    else (
      coalesce((
        select cm.allow_member_chat
        from public.conversations c
        join public.communities cm on cm.id = c.community_id
        where c.id = p_conversation
      ), true)
      and not exists (
        select 1
        from public.conversation_participants p
        join public.profiles pr on pr.id = p.user_id
        where p.conversation_id = p_conversation
          and p.user_id <> auth.uid()
          and coalesce(pr.allow_dms, true) = false
      )
      and not exists (
        select 1
        from public.conversation_participants p
        join public.conversations c on c.id = p.conversation_id
        join public.notification_prefs np
          on np.user_id = p.user_id
         and np.community_id = c.community_id
        where p.conversation_id = p_conversation
          and p.user_id <> auth.uid()
          and c.community_id is not null
          and coalesce((np.prefs ->> 'chat')::boolean, true) = false
      )
    )
  end;
$fn$;
grant execute on function public.can_send_in_conversation(uuid) to authenticated;
