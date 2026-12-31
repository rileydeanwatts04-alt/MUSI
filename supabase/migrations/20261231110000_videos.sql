-- Video posts. Files are up to 50 MB, 5 a day each, and uploads stop before they could fill the storage that songs and updates need.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('videos','videos',true,52428800,'{video/mp4,video/quicktime,video/webm}');
create function public.video_room() returns boolean language sql stable security definer set search_path = public, storage as $$
 select active() and (select count(*) from storage.objects where bucket_id = 'videos' and owner_id = auth.uid()::text and created_at > now() - interval '1 day') < 5
  and (select coalesce(sum((metadata->>'size')::bigint),0) from storage.objects) < 750 * 1048576::bigint $$;
revoke all on function public.video_room() from public, anon; grant execute on function public.video_room() to authenticated;
create policy videos_add on storage.objects for insert to authenticated with check (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text and public.video_room());
create policy videos_see on storage.objects for select to authenticated using (bucket_id = 'videos' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
create policy videos_remove on storage.objects for delete to authenticated using (bucket_id = 'videos' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
alter table public.posts add column video text not null default '' check (video = '' or (video ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(mp4|mov|webm)$' and starts_with(video, author::text || '/')));
grant select (video), insert (video) on public.posts to authenticated;
create index posts_videos on public.posts (created_at desc) where video <> '';
