-- 2026-11-12 · course access modes, cloned from Skool's "Add course" panel
-- open      → every member
-- level     → members at or above `unlock_level` (or on/above `required_tier_id`)
-- buy       → one-time purchase (`price_egp`), access recorded in course_purchases
-- time      → `unlock_days` after the member joined the community
-- private   → only members granted a row in course_access
--
-- course_access_state() is the single source of truth; the app renders it and
-- (later) lessons policies can use it too.

alter table public.courses
  add column if not exists access_mode text not null default 'open',
  add column if not exists unlock_level integer,
  add column if not exists unlock_days integer,
  add column if not exists price_egp integer;

alter table public.courses drop constraint if exists courses_access_mode_check;
alter table public.courses add constraint courses_access_mode_check
  check (access_mode in ('open', 'level', 'buy', 'time', 'private'));

create table if not exists public.course_access (
  course_id uuid not null references public.courses(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (course_id, member_id)
);

create table if not exists public.course_purchases (
  id uuid primary key default uuid_generate_v4(),
  course_id uuid not null references public.courses(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  amount_egp integer,
  status public.payment_status not null default 'pending',
  paymob_order_id text,
  paymob_transaction_id text,
  created_at timestamptz not null default now(),
  unique (course_id, member_id)
);

alter table public.course_access enable row level security;
alter table public.course_purchases enable row level security;

drop policy if exists "Read own or managed course access" on public.course_access;
create policy "Read own or managed course access" on public.course_access
  for select to authenticated
  using (
    member_id = auth.uid()
    or exists (select 1 from public.courses c where c.id = course_access.course_id and c.creator_id = auth.uid())
  );

drop policy if exists "Owners manage course access" on public.course_access;
create policy "Owners manage course access" on public.course_access
  for all to authenticated
  using (exists (select 1 from public.courses c where c.id = course_access.course_id and c.creator_id = auth.uid()))
  with check (exists (select 1 from public.courses c where c.id = course_access.course_id and c.creator_id = auth.uid()));

drop policy if exists "Read own or managed course purchases" on public.course_purchases;
create policy "Read own or managed course purchases" on public.course_purchases
  for select to authenticated
  using (
    member_id = auth.uid()
    or exists (select 1 from public.courses c where c.id = course_purchases.course_id and c.creator_id = auth.uid())
  );

create or replace function public.course_access_state(p_course uuid, p_member uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  c public.courses;
  v_points integer;
  v_required_points integer;
  v_joined timestamptz;
  v_tier_order integer;
  v_required_tier_order integer;
begin
  select * into c from public.courses where id = p_course and coalesce(is_deleted, false) = false;
  if c.id is null then
    return 'missing';
  end if;

  if exists (select 1 from public.communities co where co.id = c.community_id and co.creator_id = p_member) then
    return 'granted';
  end if;

  -- the creator can also paywall/level-gate a course but members "on/above" the
  -- required tier always get in (Skool's "Or members on/above <tier>")
  if c.required_tier_id is not null then
    select t.display_order into v_required_tier_order from public.subscription_tiers t where t.id = c.required_tier_id;
    select t.display_order into v_tier_order
      from public.memberships m
      join public.subscription_tiers t on t.id = m.tier_id
      where m.community_id = c.community_id and m.member_id = p_member and m.status = 'active'
      limit 1;
    if v_required_tier_order is not null and v_tier_order is not null and v_tier_order >= v_required_tier_order then
      return 'granted';
    end if;
  end if;

  if c.access_mode = 'open' then
    return 'granted';
  end if;

  if c.access_mode = 'private' then
    return case when exists (
      select 1 from public.course_access a where a.course_id = c.id and a.member_id = p_member
    ) then 'granted' else 'private' end;
  end if;

  if c.access_mode = 'buy' then
    return case when exists (
      select 1 from public.course_purchases p
      where p.course_id = c.id and p.member_id = p_member and p.status = 'success'
    ) then 'granted' else 'buy' end;
  end if;

  if c.access_mode = 'level' then
    select coalesce(xp_total, 0) into v_points from public.profiles where id = p_member;
    v_required_points := case coalesce(c.unlock_level, 1)
      when 1 then 0
      when 2 then 5
      when 3 then 20
      when 4 then 65
      when 5 then 155
      when 6 then 515
      when 7 then 2015
      when 8 then 8015
      else 33015
    end;
    return case when coalesce(v_points, 0) >= v_required_points then 'granted' else 'level' end;
  end if;

  if c.access_mode = 'time' then
    select m.joined_at into v_joined
      from public.memberships m
      where m.community_id = c.community_id and m.member_id = p_member and m.status = 'active'
      order by m.joined_at
      limit 1;
    if v_joined is null then
      return 'time';
    end if;
    return case
      when now() >= v_joined + make_interval(days => coalesce(c.unlock_days, 0)) then 'granted'
      else 'time'
    end;
  end if;

  return 'granted';
end;
$$;

grant execute on function public.course_access_state(uuid, uuid) to authenticated;
