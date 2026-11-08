-- 2026-11-06 · affiliate programme (referral codes, clicks, signup attribution)

create table if not exists public.affiliate_codes (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  code text not null unique,
  clicks int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.affiliate_codes enable row level security;

drop policy if exists "Read own affiliate code" on public.affiliate_codes;
create policy "Read own affiliate code" on public.affiliate_codes
  for select to authenticated using (user_id = auth.uid());

create table if not exists public.affiliate_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_id uuid not null references public.profiles(id) on delete cascade,
  code text not null,
  source text,
  created_at timestamptz not null default now(),
  unique (referred_id)
);
alter table public.affiliate_referrals enable row level security;

drop policy if exists "Read own referrals" on public.affiliate_referrals;
create policy "Read own referrals" on public.affiliate_referrals
  for select to authenticated using (referrer_id = auth.uid());

-- RLS alone is not enough: PostgREST also needs table privileges
grant select on public.affiliate_codes to authenticated;
grant select on public.affiliate_referrals to authenticated;

create or replace function public.ensure_affiliate_code()
returns text
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_code text;
begin
  if v_uid is null then
    raise exception 'unauthorized';
  end if;

  select code into v_code from public.affiliate_codes where user_id = v_uid;
  if v_code is not null then
    return v_code;
  end if;

  loop
    v_code := substr(md5(v_uid::text || clock_timestamp()::text), 1, 8);
    begin
      insert into public.affiliate_codes (user_id, code) values (v_uid, v_code);
      return v_code;
    exception when unique_violation then
      -- retry with a fresh code
    end;
  end loop;
end
$fn$;

create or replace function public.register_affiliate_click(p_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $fn$
begin
  update public.affiliate_codes set clicks = clicks + 1 where code = lower(trim(p_code));
  return found;
end
$fn$;

create or replace function public.claim_affiliate_referral(p_code text, p_source text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid uuid := auth.uid();
  v_ref uuid;
begin
  if v_uid is null then
    raise exception 'unauthorized';
  end if;

  select user_id into v_ref from public.affiliate_codes where code = lower(trim(p_code));
  if v_ref is null or v_ref = v_uid then
    return false;
  end if;

  insert into public.affiliate_referrals (referrer_id, referred_id, code, source)
  values (v_ref, v_uid, lower(trim(p_code)), p_source)
  on conflict (referred_id) do nothing;

  return true;
end
$fn$;

grant execute on function public.ensure_affiliate_code() to authenticated;
grant execute on function public.register_affiliate_click(text) to anon, authenticated;
grant execute on function public.claim_affiliate_referral(text, text) to authenticated;
