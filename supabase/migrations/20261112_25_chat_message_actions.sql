-- Chat message actions: GIF messages, edit / delete / pin, and sender-only writes.
-- Applied against the live project on 2026-11-09 via the SQL editor.

-- 1. GIF messages are stored like images but keep their own type.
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
  execute format('alter type public.%I add value if not exists ''gif''', t);
end $$;

-- 2. Pin to top of the thread + edit timestamp.
alter table public.messages add column if not exists pinned_at timestamptz;
alter table public.messages add column if not exists edited_at timestamptz;

-- 3. Only the sender may rewrite content or delete a message; recipients can
--    still stamp delivery/read receipts and either side can pin.
create or replace function public.guard_message_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.sender_id is distinct from old.sender_id
      or new.content is distinct from old.content
      or new.image_url is distinct from old.image_url
      or new.audio_url is distinct from old.audio_url
      or new.is_deleted is distinct from old.is_deleted)
     and auth.uid() is distinct from old.sender_id then
    raise exception 'only the sender can change this message';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_message_update on public.messages;
create trigger trg_guard_message_update
  before update on public.messages
  for each row execute function public.guard_message_update();
