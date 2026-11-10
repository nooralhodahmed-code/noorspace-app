-- 2026-11-10 · a message you sent is already read by you
--
-- The chat dot (and the "Unread" filter in the chat popup) compares
-- conversations.last_message_at with the viewer's conversation_participants.last_read_at.
-- Inserting a message bumps last_message_at only, so the sender's own thread counted as
-- unread and the dot lit up for the person who wrote the message instead of the recipient.
--
-- The sender is by definition up to date, so stamp their last_read_at with the message's own
-- created_at. Doing it here (not only in the browser) means the dot stays correct for any
-- client, and both timestamps come from the same row, so no clock skew is involved.

create or replace function public.stamp_sender_read_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  update public.conversation_participants
     set last_read_at = new.created_at
   where conversation_id = new.conversation_id
     and user_id = new.sender_id
     and (last_read_at is null or last_read_at < new.created_at);

  return new;
end;
$fn$;

drop trigger if exists trg_stamp_sender_read_at on public.messages;
create trigger trg_stamp_sender_read_at
after insert on public.messages
for each row execute function public.stamp_sender_read_at();

-- One-time cleanup: clear the bogus dot on every thread whose newest message the member
-- wrote themselves. Threads whose newest message came from the other person keep their dot.
update public.conversation_participants p
   set last_read_at = c.last_message_at
  from public.conversations c
 where c.id = p.conversation_id
   and c.last_message_at is not null
   and (p.last_read_at is null or p.last_read_at < c.last_message_at)
   and exists (
     select 1
       from public.messages m
      where m.conversation_id = p.conversation_id
        and m.sender_id = p.user_id
        and m.created_at = c.last_message_at
   );
