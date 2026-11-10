-- 2026-11-10 · landing video on the group About page
--
-- Skool's "Add media" dialog accepts a YouTube/Loom/Vimeo/Wistia link (or an uploaded file) next to
-- the landing images. communities.media_urls already holds the image strip, so the video the owner
-- picks needs its own column; it is rendered as an embed on the public About page.

alter table public.communities
  add column if not exists landing_video_url text;
