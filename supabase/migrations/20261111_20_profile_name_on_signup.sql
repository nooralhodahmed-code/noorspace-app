-- 2026-11-11 · new accounts were never storing their name
--
-- handle_new_user() inserted only (id, role, onboarding_completed), so profiles.full_name
-- stayed NULL even though signup sends data.full_name in the auth metadata. Every account
-- without a name fell back to the generic label "Community admin" everywhere it appeared.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  insert into public.profiles (id, role, onboarding_completed, full_name)
  values (
    new.id,
    'member',
    false,
    nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')), '')
  )
  on conflict (id) do update
    set full_name = coalesce(public.profiles.full_name, excluded.full_name);
  return new;
end
$fn$;

-- Backfill existing accounts from the name they typed at signup.
update public.profiles p
set full_name = nullif(trim(coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', '')), '')
from auth.users u
where u.id = p.id
  and coalesce(nullif(trim(p.full_name), ''), '') = ''
  and nullif(trim(coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', '')), '') is not null;
