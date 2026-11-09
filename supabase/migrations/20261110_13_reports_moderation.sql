-- 2026-11-10 · moderation: a place to actually work the report queue
-- Before this, a report created a notification for the creator that linked to
-- the community root and there was no screen (and no UPDATE policy) to resolve it.

grant update on public.content_reports to authenticated;

drop policy if exists "Admins see community reports" on public.content_reports;
create policy "Admins see community reports"
  on public.content_reports
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.posts p
      join public.memberships m on m.community_id = p.community_id
      where content_reports.target_type = 'post'
        and p.id = content_reports.target_id
        and m.member_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
    or exists (
      select 1
      from public.comments cm
      join public.posts p on p.id = cm.post_id
      join public.memberships m on m.community_id = p.community_id
      where content_reports.target_type = 'comment'
        and cm.id = content_reports.target_id
        and m.member_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
  );

drop policy if exists "Admins resolve reports" on public.content_reports;
create policy "Admins resolve reports"
  on public.content_reports
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.posts p
      join public.memberships m on m.community_id = p.community_id
      where content_reports.target_type = 'post'
        and p.id = content_reports.target_id
        and m.member_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
    or exists (
      select 1
      from public.comments cm
      join public.posts p on p.id = cm.post_id
      join public.memberships m on m.community_id = p.community_id
      where content_reports.target_type = 'comment'
        and cm.id = content_reports.target_id
        and m.member_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
  )
  with check (
    status in ('open', 'resolved', 'dismissed')
  );

-- Point the notification at the queue instead of the community root.
create or replace function public.notify_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  k uuid;
  s text;
begin
  select coalesce(c1.creator_id, c2.creator_id), coalesce(c1.slug, c2.slug) into k, s
  from public.content_reports r
  left join public.posts p1 on r.target_type = 'post' and p1.id = r.target_id
  left join public.communities c1 on c1.id = p1.community_id
  left join public.comments m on r.target_type = 'comment' and m.id = r.target_id
  left join public.posts p2 on p2.id = m.post_id
  left join public.communities c2 on c2.id = p2.community_id
  where r.id = new.id;

  if k is not null then
    insert into public.notifications (user_id, actor_id, type, title, body, link)
    values (
      k,
      new.reporter_id,
      'report',
      'New report: ' || new.reason,
      left(coalesce(new.details, ''), 140),
      '/' || s || '/-/reports'
    );
  end if;

  return new;
end
$fn$;
