-- 2026-11-06 · per-post read tracking (powers the "Unread" filter + blue dots)

create table if not exists public.post_reads (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.post_reads enable row level security;
grant select, insert, update, delete on public.post_reads to authenticated;

drop policy if exists "Own post reads" on public.post_reads;
create policy "Own post reads" on public.post_reads
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
