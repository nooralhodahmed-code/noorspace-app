-- Course pages carry rich text (Skool's Tiptap editor) and their own publish state.
alter table public.lessons add column if not exists content text;
alter table public.lessons add column if not exists status text default 'published';
