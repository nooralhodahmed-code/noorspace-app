-- Chat read state: participants must be able to stamp their own last_read_at.
-- Applied against the live project on 2026-11-09 via the SQL editor.

-- Without an UPDATE policy the client's `last_read_at` write was silently
-- dropped by RLS, so the unread dot never cleared after opening a thread.
create or replace function public.guard_participation_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.conversation_id is distinct from old.conversation_id
     or new.user_id is distinct from old.user_id then
    raise exception 'cannot change conversation or member';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_participation_update on public.conversation_participants;
create trigger trg_guard_participation_update
  before update on public.conversation_participants
  for each row execute function public.guard_participation_update();

drop policy if exists "Members update own participation" on public.conversation_participants;
create policy "Members update own participation"
  on public.conversation_participants
  for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
