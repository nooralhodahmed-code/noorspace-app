-- Voice messages + WhatsApp-style delivery/read receipts for 1:1 chat.
-- Applied against the live project on 2026-11-09 via the SQL editor.

-- 1. New message type for voice notes.
do $$
declare
  t text;
begin
  select tp.typname into t
  from pg_attribute a
  join pg_type tp on tp.oid = a.atttypid
  where a.attrelid = 'public.messages'::regclass
    and a.attname = 'type'
    and a.attnum > 0;
  execute format('alter type public.%I add value if not exists ''audio''', t);
end $$;

-- 2. Voice payload + per-message delivery / read timestamps.
alter table public.messages add column if not exists audio_url text;
alter table public.messages add column if not exists delivered_at timestamptz;
alter table public.messages add column if not exists read_at timestamptz;

-- 3. Chat participants must be able to see who the other side of a thread is,
--    otherwise every conversation renders as "Member".
create or replace function public.is_conversation_participant(p_conversation uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_participants
    where conversation_id = p_conversation and user_id = auth.uid()
  );
$$;

revoke all on function public.is_conversation_participant(uuid) from public;
grant execute on function public.is_conversation_participant(uuid) to authenticated;

create policy "Members see participants of their conversations"
  on public.conversation_participants
  for select
  using (public.is_conversation_participant(conversation_id));

-- Realtime already publishes public.messages, so UPDATE payloads drive the
-- tick marks in the sender's chat window.
