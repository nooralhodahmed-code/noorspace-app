-- 2026-11-06 · content reports (flag posts / comments)
-- Applied to project zndqeqhibpsqvsqxyhxy

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment')),
  target_id uuid not null,
  reason text not null,
  details text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

alter table public.content_reports enable row level security;
grant select, insert on public.content_reports to authenticated;

drop policy if exists "Report as self" on public.content_reports;
create policy "Report as self" on public.content_reports
  for insert to authenticated
  with check (reporter_id = auth.uid());

drop policy if exists "See own reports" on public.content_reports;
create policy "See own reports" on public.content_reports
  for select to authenticated
  using (
    reporter_id = auth.uid()
    or exists (
      select 1 from public.posts p
      join public.communities c on c.id = p.community_id
      where p.id = content_reports.target_id and c.creator_id = auth.uid()
    )
  );

create or replace function public.notify_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_creator uuid;
  v_slug text;
begin
  if new.target_type = 'post' then
    select c.creator_id, c.slug into v_creator, v_slug
    from public.posts p
    join public.communities c on c.id = p.community_id
    where p.id = new.target_id;
  else
    select c.creator_id, c.slug into v_creator, v_slug
    from public.comments cm
    join public.posts p on p.id = cm.post_id
    join public.communities c on c.id = p.community_id
    where cm.id = new.target_id;
  end if;

  if v_creator is not null then
    insert into public.notifications (user_id, actor_id, type, title, body, link)
    values (
      v_creator,
      new.reporter_id,
      'report',
      'New report: ' || new.reason,
      left(coalesce(new.details, ''), 140),
      '/' || coalesce(v_slug, '')
    );
  end if;

  return new;
end
$fn$;

drop trigger if exists trg_notify_report on public.content_reports;
create trigger trg_notify_report
  after insert on public.content_reports
  for each row execute function public.notify_report();
