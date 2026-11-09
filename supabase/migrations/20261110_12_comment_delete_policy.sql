-- 2026-11-10 · comment deletion was impossible
-- Symptom: deleting a comment returned 403 / 42501
-- "new row violates row-level security policy for table \"comments\"".
--
-- Cause: the app soft-deleted (update comments set is_deleted = true). An UPDATE
-- must also satisfy the "Hide deleted comments" SELECT policy (is_deleted = false),
-- which the new row can never do — so the write was always rejected.
--
-- Fix: the app now hard-deletes (select/insert/delete policies already existed and
-- "Comment owners delete" covers the author + community creator). This UPDATE policy
-- is kept so moderators can still soft-delete through the API instead.

drop policy if exists "Author or admin update comment" on public.comments;
create policy "Author or admin update comment"
  on public.comments
  for update
  to authenticated
  using (
    author_id = auth.uid()
    or exists (
      select 1
      from public.posts p
      join public.memberships m on m.community_id = p.community_id
      where p.id = comments.post_id
        and m.member_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
  )
  with check (
    author_id = auth.uid()
    or exists (
      select 1
      from public.posts p
      join public.memberships m on m.community_id = p.community_id
      where p.id = comments.post_id
        and m.member_id = auth.uid()
        and m.role in ('owner', 'admin')
    )
  );
