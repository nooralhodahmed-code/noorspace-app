-- 31: a community's creator cannot review their own community.
-- Reviews are for members only, and the creator is never a reviewer of their own group.
-- Enforced in the database so it also holds if the UI is bypassed.

create or replace function public.block_creator_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.communities c
    where c.id = new.community_id
      and c.creator_id = new.member_id
  ) then
    raise exception 'A community creator cannot review their own community'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_block_creator_review on public.community_reviews;

create trigger trg_block_creator_review
before insert or update on public.community_reviews
for each row execute function public.block_creator_review();

-- Clean up any self-review that slipped through before the trigger existed.
delete from public.community_reviews r
using public.communities c
where c.id = r.community_id
  and c.creator_id = r.member_id;
