-- 2026-11-11 · community invites
-- An invite is a token link (/{slug}?invite=TOKEN). It works for guests too:
-- they sign up, come back with the token, and are joined automatically.

create table if not exists public.community_invites (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  token text not null unique,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked boolean not null default false,
  uses integer not null default 0
);

create index if not exists community_invites_community_idx on public.community_invites (community_id);

alter table public.community_invites enable row level security;

grant select, insert, update on public.community_invites to authenticated;

drop policy if exists "Admins read invites" on public.community_invites;
create policy "Admins read invites"
  on public.community_invites
  for select
  to authenticated
  using (
    exists (select 1 from public.communities c where c.id = community_invites.community_id and c.creator_id = auth.uid())
    or exists (
      select 1 from public.memberships m
      where m.community_id = community_invites.community_id
        and m.member_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
  );

drop policy if exists "Admins create invites" on public.community_invites;
create policy "Admins create invites"
  on public.community_invites
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and (
      exists (select 1 from public.communities c where c.id = community_id and c.creator_id = auth.uid())
      or exists (
        select 1 from public.memberships m
        where m.community_id = community_invites.community_id
          and m.member_id = auth.uid()
          and m.role in ('owner', 'admin')
      )
    )
  );

drop policy if exists "Admins revoke invites" on public.community_invites;
create policy "Admins revoke invites"
  on public.community_invites
  for update
  to authenticated
  using (
    exists (select 1 from public.communities c where c.id = community_invites.community_id and c.creator_id = auth.uid())
    or exists (
      select 1 from public.memberships m
      where m.community_id = community_invites.community_id
        and m.member_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
  )
  with check (revoked is not null);

-- Redeem: joins the caller to the invite's community. Safe to call twice.
create or replace function public.redeem_invite(p_token text)
returns text
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_community uuid;
  v_slug text;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  select i.community_id, c.slug
    into v_community, v_slug
  from public.community_invites i
  join public.communities c on c.id = i.community_id
  where i.token = p_token
    and i.revoked = false
    and c.is_published = true
    and c.is_deleted = false;

  if v_community is null then
    raise exception 'invalid invite';
  end if;

  insert into public.memberships (community_id, member_id, status)
  select v_community, auth.uid(), 'active'
  where not exists (
    select 1 from public.memberships m
    where m.community_id = v_community and m.member_id = auth.uid()
  );

  update public.community_invites set uses = uses + 1 where token = p_token;

  return v_slug;
end
$fn$;

grant execute on function public.redeem_invite(text) to authenticated;
