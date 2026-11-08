-- 2026-11-06 · notification email queue
-- notifications INSERT -> email_queue -> drained by /api/cron/emails
-- and opportunistically by app/layout.tsx (after()).
--
-- The drain secret lives in public.app_secrets ('email_drain') and must match
-- the EMAIL_DRAIN_SECRET env var used by the app.

create table if not exists public.app_secrets (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);
alter table public.app_secrets enable row level security;

-- generate once (idempotent): copy the value into EMAIL_DRAIN_SECRET
insert into public.app_secrets (name, value)
values ('email_drain', md5(random()::text || clock_timestamp()::text))
on conflict (name) do nothing;

create table if not exists public.email_queue (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null unique references public.notifications(id) on delete cascade,
  to_email text not null,
  subject text not null,
  title text not null,
  body text,
  link text,
  kind text,
  status text not null default 'pending',
  attempts int not null default 0,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table public.email_queue enable row level security;
-- no policies on purpose: only security-definer RPCs below can touch it

create or replace function public.notification_email_pref(p_type text)
returns text
language sql
immutable
as $fn$
  select case p_type
    when 'comment' then 'new_comments'
    when 'new_post' then 'new_posts'
    when 'join' then 'new_member'
    when 'report' then 'pending_requests'
    when 'message' then 'chat'
    else null
  end
$fn$;

create or replace function public.queue_notification_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_key text;
  v_email text;
  v_pref boolean;
begin
  v_key := public.notification_email_pref(new.type);
  if v_key is null then
    return new;
  end if;

  select (p.prefs ->> v_key)::boolean into v_pref
  from public.notification_prefs p
  where p.user_id = new.user_id
    and (p.community_id = new.community_id or p.community_id is null)
  order by (p.community_id is not null) desc
  limit 1;

  if v_pref is false then
    return new;
  end if;

  select u.email into v_email from auth.users u where u.id = new.user_id;
  if v_email is null or v_email = '' then
    return new;
  end if;

  insert into public.email_queue (notification_id, to_email, subject, title, body, link, kind)
  values (new.id, v_email, new.title, new.title, new.body, new.link, new.type)
  on conflict (notification_id) do nothing;

  return new;
end
$fn$;

drop trigger if exists trg_queue_notification_email on public.notifications;
create trigger trg_queue_notification_email
  after insert on public.notifications
  for each row execute function public.queue_notification_email();

-- Claims a batch (marks them 'sending'). Returns jsonb so PostgREST can serve it.
create or replace function public.claim_emails_json(p_secret text, p_limit int default 10)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_rows jsonb;
begin
  if p_secret is null or p_secret <> (select value from public.app_secrets where name = 'email_drain') then
    raise exception 'unauthorized';
  end if;

  with picked as (
    select id from public.email_queue
    where (status in ('pending', 'failed') and attempts < 3)
       or (status = 'sending' and created_at < now() - interval '10 minutes')
    order by created_at
    limit greatest(coalesce(p_limit, 10), 1)
  ), upd as (
    update public.email_queue q
    set status = 'sending', attempts = q.attempts + 1
    from picked
    where q.id = picked.id
    returning q.*
  )
  select coalesce(jsonb_agg(to_jsonb(upd)), '[]'::jsonb) into v_rows from upd;

  return v_rows;
end
$fn$;

create or replace function public.finish_email(p_secret text, p_id uuid, p_ok boolean, p_error text default null)
returns void
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if p_secret is null or p_secret <> (select value from public.app_secrets where name = 'email_drain') then
    raise exception 'unauthorized';
  end if;

  update public.email_queue
  set status = case when p_ok then 'sent' else 'failed' end,
      sent_at = case when p_ok then now() else sent_at end,
      error = p_error
  where id = p_id and status = 'sending';
end
$fn$;

grant execute on function public.claim_emails_json(text, int) to anon, authenticated;
grant execute on function public.finish_email(text, uuid, boolean, text) to anon, authenticated;
