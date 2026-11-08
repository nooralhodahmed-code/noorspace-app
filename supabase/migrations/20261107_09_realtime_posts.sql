-- Realtime for the community feed.
-- Without this, post INSERTs never reach the client, so the
-- "Load N new posts" bar under the category pills can never appear.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'posts'
  ) then
    alter publication supabase_realtime add table public.posts;
  end if;
end $$;
