-- 2026-11-11 · community media strip (the 90x90 thumbnail row under the cover)
-- Owners can add / remove images; they show under the cover exactly like Skool.

alter table public.communities
  add column if not exists media_urls jsonb not null default '[]'::jsonb;

insert into storage.buckets (id, name, public)
values ('community-media', 'community-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Community media is public" on storage.objects;
create policy "Community media is public"
  on storage.objects
  for select
  using (bucket_id = 'community-media');

drop policy if exists "Community owners upload media" on storage.objects;
create policy "Community owners upload media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'community-media'
    and exists (
      select 1 from public.communities c
      where c.creator_id = auth.uid()
        and (storage.foldername(name))[1] = c.id::text
    )
  );

drop policy if exists "Community owners delete media" on storage.objects;
create policy "Community owners delete media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'community-media'
    and (
      owner = auth.uid()
      or exists (
        select 1 from public.communities c
        where c.creator_id = auth.uid()
          and (storage.foldername(name))[1] = c.id::text
      )
    )
  );
