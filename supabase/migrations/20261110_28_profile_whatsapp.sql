-- 2026-11-10 · WhatsApp contact, consent and notification preferences on the profile
--
-- The signup dialog stores the number and the two consents on the auth user's metadata
-- (raw_user_meta_data) because that survives every auth flow. Support/admin screens need to
-- read the same data without touching auth schema, so we mirror it onto public.profiles and
-- record when marketing consent was given.

alter table public.profiles
  add column if not exists whatsapp text,
  add column if not exists whatsapp_marketing boolean not null default false,
  add column if not exists whatsapp_marketing_at timestamptz,
  add column if not exists whatsapp_notifications boolean not null default true;

create or replace function public.sync_profile_whatsapp()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_phone text := nullif(btrim(coalesce(new.raw_user_meta_data->>'whatsapp', '')), '');
  v_marketing boolean := coalesce((new.raw_user_meta_data->>'whatsapp_marketing')::boolean, false);
  v_notifications boolean := coalesce((new.raw_user_meta_data->>'whatsapp_notifications')::boolean, true);
begin
  update public.profiles p
     set whatsapp = v_phone,
         whatsapp_notifications = v_notifications,
         whatsapp_marketing_at = case
           when v_marketing and p.whatsapp_marketing is not true then now()
           when v_marketing then p.whatsapp_marketing_at
           else null
         end,
         whatsapp_marketing = v_marketing
   where p.id = new.id;

  return new;
end;
$fn$;

-- Runs after handle_new_user (alphabetically last) so the profile row already exists.
drop trigger if exists zz_sync_profile_whatsapp on auth.users;
create trigger zz_sync_profile_whatsapp
after insert or update of raw_user_meta_data on auth.users
for each row execute function public.sync_profile_whatsapp();
