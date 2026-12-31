-- Artists, songs, albums and playlists members keep on their profile. Names come from Spotify itself, through the spotify function.
create table public.spotify_picks (
  id uuid primary key default gen_random_uuid(),
  member uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('artist','track','album','playlist')),
  spotify_id text not null check (spotify_id ~ '^[A-Za-z0-9]{22}$'),
  title text not null check (length(title) between 1 and 200),
  image text not null default '' check (image = '' or (length(image) < 400 and image ~ '^https://[a-z0-9.-]+\.(scdn\.co|spotifycdn\.com)/')),
  mine boolean not null default false check (not mine or kind = 'artist'),
  created_at timestamptz not null default now(),
  unique (member, kind, spotify_id)
);
create unique index spotify_picks_mine on public.spotify_picks (member) where mine;
create index spotify_picks_new on public.spotify_picks (created_at desc);
alter table public.spotify_picks enable row level security;
revoke all on public.spotify_picks from anon, authenticated;
grant select, delete on public.spotify_picks to authenticated;
grant all on public.spotify_picks to service_role;
create policy read on public.spotify_picks for select to authenticated using (not blocked_with(member) or is_admin());
create policy drop_own on public.spotify_picks for delete to authenticated using (member = (select auth.uid()) or is_admin());

create function public.add_spotify(who uuid, k text, sid text, t text, img text) returns void language plpgsql security definer set search_path = public as $$ begin
  perform 1 from profiles where id = who and (banned_until is null or banned_until < now()) for update;
  if not found then raise exception 'Your account can’t do that right now'; end if;
  if (select count(*) from spotify_picks where member = who) >= 60 and not exists (select 1 from spotify_picks where member = who and kind = k and spotify_id = sid) then raise exception 'You can keep 60. Remove one first.'; end if;
  insert into spotify_picks (member, kind, spotify_id, title, image) values (who, k, sid, left(t, 200), img)
    on conflict (member, kind, spotify_id) do update set title = excluded.title, image = excluded.image; end $$;
revoke all on function public.add_spotify(uuid,text,text,text,text) from public, anon, authenticated;
grant execute on function public.add_spotify(uuid,text,text,text,text) to service_role;

-- Marks one artist as the member's own Spotify page, or none.
create function public.my_spotify(pick uuid, on_ boolean) returns void language plpgsql security definer set search_path = public as $$ begin
  if not active() then raise exception 'Your account can’t do that right now'; end if;
  if not exists (select 1 from spotify_picks where id = pick and member = auth.uid() and kind = 'artist') then raise exception 'Pick an artist from your list'; end if;
  update spotify_picks set mine = false where member = auth.uid() and mine;
  if on_ then update spotify_picks set mine = true where id = pick; end if; end $$;
revoke all on function public.my_spotify(uuid,boolean) from public, anon;
grant execute on function public.my_spotify(uuid,boolean) to authenticated;
