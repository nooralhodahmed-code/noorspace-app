-- 2026-11-06 · follow notifications
-- Makes the "Following" filter in the notification panel real and gives new
-- followers an in-app notification (no email, so it does not spam).

create or replace function public.notify_new_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if new.follower_id = new.following_id then
    return new;
  end if;

  insert into public.notifications (user_id, actor_id, type, title, body, link)
  select
    new.following_id,
    new.follower_id,
    'follow',
    'started following you',
    null,
    case when pr.username is not null then '/@' || pr.username else '/' end
  from public.profiles pr
  where pr.id = new.follower_id;

  return new;
end
$fn$;

drop trigger if exists trg_notify_new_follow on public.follows;
create trigger trg_notify_new_follow
  after insert on public.follows
  for each row execute function public.notify_new_follow();
