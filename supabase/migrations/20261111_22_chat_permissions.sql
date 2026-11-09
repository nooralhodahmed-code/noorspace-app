-- 2026-11-11 · who can message whom
--
-- 1. Every member decides whether other members may message them (profiles.allow_dms).
--    The community creator and admins are never blocked — they can always reach a member.
-- 2. The creator can switch member-to-member chat off for the whole community
--    (communities.allow_member_chat). Messaging the owner/admins still works.
-- 3. Enforced in the database: a message insert is rejected unless the sender is allowed.

alter table public.profiles add column if not exists allow_dms boolean not null default true;
alter table public.communities add column if not exists allow_member_chat boolean not null default true;

-- The public profile view is what the app reads for other people, so it has to expose the flag.
create or replace view public.public_profiles as
select
  id,
  username,
  full_name,
  coalesce(display_name, full_name) as display_name,
  avatar_url,
  bio,
  role,
  xp_total,
  country,
  city,
  allow_dms
from public.profiles;

grant select on public.public_profiles to authenticated, anon;

create or replace function public.can_send_in_conversation(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select case
    -- signed in?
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
    -- member-to-member: the community has to allow it and the recipient has to accept it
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
    )
  end;
$fn$;

grant execute on function public.can_send_in_conversation(uuid) to authenticated;

drop policy if exists "Participants send messages" on public.messages;
create policy "Participants send messages"
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversation_participants p
      where p.conversation_id = messages.conversation_id and p.user_id = auth.uid()
    )
    and public.can_send_in_conversation(messages.conversation_id)
  );
