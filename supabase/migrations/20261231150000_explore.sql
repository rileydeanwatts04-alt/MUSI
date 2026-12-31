-- Radar, Scout, Charts, Radio, Blind discovery, Universe, One song one story, Wall, Playlists, Passport and Career.
-- Everything is worked out from what members really do. Nothing is made up and nobody can pay for a place.
create function public.fine(who uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from profiles where id = who and not official and (banned_until is null or banned_until < now())) and not blocked_with(who) $$;
create function public.artist_card(who uuid) returns jsonb language sql stable security definer set search_path = public as $$
 select jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'plus', plus(p), 'role', p.role, 'badges', p.badges, 'tags', p.tags, 'genres', p.genres, 'location', p.location, 'followers', (select count(*) from follows where followed = p.id)) from profiles p where p.id = who $$;
create function public.songs_open() returns table (id uuid, author uuid, body text, audio text, created_at timestamptz) language sql stable security definer set search_path = public as $$
 select p.id, p.author, p.body, p.audio, p.created_at from posts p where p.audio <> '' and not p.removed and not p.plus_only and fine(p.author) $$;
create function public.song_card(p uuid, hide boolean default false) returns jsonb language sql stable security definer set search_path = public as $$
 select jsonb_build_object('id', x.id, 'body', case when hide then '' else x.body end, 'audio', x.audio, 'at', x.created_at, 'by', case when not hide then artist_card(x.author) end) from posts x where x.id = p $$;
revoke all on function public.fine(uuid), public.artist_card(uuid), public.songs_open(), public.song_card(uuid,boolean) from public, anon, authenticated;

create function public.charts(days integer, fresh boolean) returns jsonb language plpgsql stable security definer set search_path = public as $$ declare a timestamptz := now() - make_interval(days => least(greatest(coalesce(days, 7), 1), 3650)); begin
 if not active() then raise exception 'Sign in first'; end if;
 return coalesce((select jsonb_agg(song_card(q.id) || jsonb_build_object('likes', q.l, 'comments', q.c, 'plays', q.n) order by q.pts desc, q.created_at desc) from (select w.*, w.l + 2 * w.c + w.n as pts from (
  select s.id, s.created_at, (select count(*) from likes where post = s.id and author <> s.author and created_at >= a) l, (select count(distinct author) from comments where post = s.id and author <> s.author and created_at >= a) c, (select count(*) from artist_events where kind = 'play' and ref = s.id and at >= a) n
  from songs_open() s where not coalesce(fresh, false) or (select count(*) from follows where followed = s.author) < 100) w where w.l + w.c + w.n > 0 order by pts desc, w.created_at desc limit 40) q), '[]'); end $$;

create function public.radar() returns jsonb language plpgsql stable security definer set search_path = public as $$ begin
 if not active() then raise exception 'Sign in first'; end if;
 return coalesce((select jsonb_agg(artist_card(q.author) || jsonb_build_object('new_followers', q.f, 'new_likes', q.l, 'new_plays', q.n, 'song', (select song_card(s.id) from songs_open() s where s.author = q.author order by s.created_at desc limit 1)) order by q.heat desc) from (select w.*, (3 * w.f + w.l + w.n) - (3 * w.f0 + w.l0 + w.n0) as heat from (select o.author,
   (select count(*) from follows where followed = o.author and created_at > now() - interval '7 days') f, (select count(*) from follows where followed = o.author and created_at between now() - interval '14 days' and now() - interval '7 days') f0,
   (select count(*) from likes k join posts p on p.id = k.post where p.author = o.author and k.author <> o.author and k.created_at > now() - interval '7 days') l, (select count(*) from likes k join posts p on p.id = k.post where p.author = o.author and k.author <> o.author and k.created_at between now() - interval '14 days' and now() - interval '7 days') l0,
   (select count(*) from artist_events e where e.owner = o.author and e.kind = 'play' and e.at > now() - interval '7 days') n, (select count(*) from artist_events e where e.owner = o.author and e.kind = 'play' and e.at between now() - interval '14 days' and now() - interval '7 days') n0
   from (select distinct author from songs_open()) o) w where w.f + w.l + w.n > 0 order by heat desc limit 24) q where q.heat > 0), '[]'); end $$;

create function public.scout(genre text, tag text, town text) returns jsonb language plpgsql stable security definer set search_path = public as $$ begin
 if not active() then raise exception 'Sign in first'; end if;
 return coalesce((select jsonb_agg(artist_card(q.id) || jsonb_build_object('songs', q.n, 'song', (select song_card(s.id) from songs_open() s where s.author = q.id order by s.created_at desc limit 1)) order by q.n desc, q.name) from (
  select p.id, p.name, (select count(*) from songs_open() s where s.author = p.id) n from profiles p where p.id <> auth.uid() and fine(p.id) and (coalesce(genre, '') = '' or genre = any (p.genres)) and (coalesce(tag, '') = '' or tag = any (p.tags)) and (coalesce(trim(town), '') = '' or position(lower(trim(town)) in lower(p.location)) > 0)
   and (p.tags && array['Musician','Producer','Singer','Rapper','Songwriter','DJ'] or exists (select 1 from songs_open() s where s.author = p.id)) order by n desc, p.name limit 40) q), '[]'); end $$;

create function public.radio(genre text, blind boolean) returns jsonb language plpgsql volatile security definer set search_path = public as $$ begin
 if not active() then raise exception 'Sign in first'; end if;
 return coalesce((select jsonb_agg(song_card(q.id, coalesce(blind, false))) from (select s.id from songs_open() s join profiles p on p.id = s.author where (coalesce(genre, '') = '' or genre = any (p.genres)) and (not coalesce(blind, false) or s.author <> auth.uid()) order by random() limit 25) q), '[]'); end $$;
create function public.unveil(p uuid) returns jsonb language sql stable security definer set search_path = public as $$ select song_card(s.id) from songs_open() s where active() and s.id = p $$;

create function public.universe() returns jsonb language plpgsql stable security definer set search_path = public as $$ declare ids uuid[]; begin
 if not active() then raise exception 'Sign in first'; end if;
 select array_agg(id) into ids from (select p.id from profiles p where fine(p.id) order by (p.id = auth.uid()) desc, (select count(*) from follows where followed = p.id) desc, p.created_at limit 200) q;
 return jsonb_build_object('stars', coalesce((select jsonb_agg(artist_card(i)) from unnest(ids) i), '[]'), 'links', coalesce((select jsonb_agg(jsonb_build_array(follower, followed)) from (select follower, followed from follows where follower = any (ids) and followed = any (ids) limit 1500) f), '[]')); end $$;

-- One song, one story: one a day, the one that has waited longest.
create table public.story_days (day date primary key, post uuid not null references public.posts(id) on delete cascade);
create index story_days_post on public.story_days (post);
alter table public.story_days enable row level security; revoke all on public.story_days from anon, authenticated;
create function public.stories() returns jsonb language plpgsql volatile security definer set search_path = public as $$ declare d date := (now() at time zone 'Europe/London')::date; begin
 if not active() then raise exception 'Sign in first'; end if;
 insert into story_days select d, p.id from posts p join profiles f on f.id = p.author where p.kind = 'story' and p.audio <> '' and not p.removed and not p.plus_only and (f.banned_until is null or f.banned_until < now()) and not exists (select 1 from story_days where day = d)
  order by (select max(day) from story_days where post = p.id) nulls first, p.created_at limit 1 on conflict do nothing;
 return coalesce((select jsonb_agg(song_card(s.post) || jsonb_build_object('day', s.day) order by s.day desc) from (select * from story_days order by day desc limit 14) s where s.post in (select id from songs_open())), '[]'); end $$;

-- The Wall: one note a day each.
create table public.wall_notes (id uuid primary key default gen_random_uuid(), author uuid not null default auth.uid() references public.profiles(id) on delete cascade, body text not null check (length(trim(body)) between 1 and 140), colour text not null default 'purple' check (colour in ('purple','pink','teal','amber','blue')), created_at timestamptz not null default now());
create index wall_notes_new on public.wall_notes (created_at desc); create index wall_notes_author on public.wall_notes (author, created_at);
alter table public.wall_notes enable row level security; revoke all on public.wall_notes from anon, authenticated; grant select, delete on public.wall_notes to authenticated; grant insert (body, colour) on public.wall_notes to authenticated;
create function public.wall_room() returns boolean language sql stable security definer set search_path = public as $$ select not exists (select 1 from wall_notes where author = auth.uid() and (created_at at time zone 'Europe/London')::date = (now() at time zone 'Europe/London')::date) $$;
create policy see on public.wall_notes for select to authenticated using (not blocked_with(author) or (select is_admin()));
create policy add on public.wall_notes for insert to authenticated with check (author = (select auth.uid()) and (select active()) and wall_room());
create policy remove on public.wall_notes for delete to authenticated using (author = (select auth.uid()) or (select is_admin()));
create trigger keep_kind before insert on public.wall_notes for each row execute function keep_kind('body');

-- Playlists anyone can make. The owner chooses whether others can add songs.
create table public.playlists (id uuid primary key default gen_random_uuid(), owner uuid not null default auth.uid() references public.profiles(id) on delete cascade, title text not null check (length(trim(title)) between 1 and 60), about text not null default '' check (length(about) <= 200), open boolean not null default true, created_at timestamptz not null default now());
create table public.playlist_songs (playlist uuid not null references public.playlists(id) on delete cascade, post uuid not null references public.posts(id) on delete cascade, member uuid not null default auth.uid() references public.profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key (playlist, post));
create index playlists_owner on public.playlists (owner); create index playlist_songs_post on public.playlist_songs (post); create index playlist_songs_member on public.playlist_songs (member);
alter table public.playlists enable row level security; alter table public.playlist_songs enable row level security; revoke all on public.playlists, public.playlist_songs from anon, authenticated;
grant select, delete on public.playlists, public.playlist_songs to authenticated; grant insert (title, about, open), update (title, about, open) on public.playlists to authenticated; grant insert (playlist, post) on public.playlist_songs to authenticated;
create function public.playlist_can(l uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from playlists where id = l and (owner = auth.uid() or (open and not blocked_with(owner)))) and (select count(*) from playlist_songs where playlist = l) < 100 $$;
create function public.playlist_mine(l uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from playlists where id = l and owner = auth.uid()) $$;
create function public.song_ok(p uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from songs_open() where id = p) $$;
create function public.playlist_room() returns boolean language sql stable security definer set search_path = public as $$ select count(*) < 20 from playlists where owner = auth.uid() $$;
create policy see on public.playlists for select to authenticated using (not blocked_with(owner) or (select is_admin()));
create policy add on public.playlists for insert to authenticated with check (owner = (select auth.uid()) and (select active()) and playlist_room());
create policy change on public.playlists for update to authenticated using (owner = (select auth.uid()) and (select active())) with check (owner = (select auth.uid()));
create policy remove on public.playlists for delete to authenticated using (owner = (select auth.uid()) or (select is_admin()));
create policy see on public.playlist_songs for select to authenticated using (exists (select 1 from playlists where id = playlist));
create policy add on public.playlist_songs for insert to authenticated with check (member = (select auth.uid()) and (select active()) and playlist_can(playlist) and song_ok(post));
create policy remove on public.playlist_songs for delete to authenticated using (member = (select auth.uid()) or playlist_mine(playlist) or (select is_admin()));
create trigger keep_kind before insert or update of title, about on public.playlists for each row execute function keep_kind('title', 'about');
create function public.playlist_all() returns jsonb language sql stable security definer set search_path = public as $$
 select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title, 'about', l.about, 'open', l.open, 'mine', l.owner = auth.uid(), 'owner', l.owner, 'name', p.name, 'songs', (select count(*) from playlist_songs where playlist = l.id)) order by (l.owner = auth.uid()) desc, l.created_at desc), '[]') from (select * from playlists order by created_at desc limit 200) l join profiles p on p.id = l.owner where active() and (l.owner = auth.uid() or fine(l.owner)) $$;
create function public.playlist_get(l uuid) returns jsonb language sql stable security definer set search_path = public as $$
 select coalesce(jsonb_agg(song_card(s.post) || jsonb_build_object('added', s.member, 'added_by', p.name) order by s.created_at), '[]') from playlist_songs s join profiles p on p.id = s.member join playlists x on x.id = s.playlist where active() and s.playlist = l and not blocked_with(x.owner) and s.post in (select id from songs_open()) $$;

-- Passport: a stamp for every gig whose door scanned your ticket. Career: your real milestones.
create function public.passport() returns jsonb language sql stable security definer set search_path = public as $$
 select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', g.title, 'venue', g.venue, 'town', g.town, 'day', t.used_at, 'genre', g.genre) order by t.used_at desc), '[]') from tickets t join gigs g on g.id = t.gig where t.holder = auth.uid() and t.used_at is not null $$;
create function public.career() returns jsonb language sql stable security definer set search_path = public as $$
 select jsonb_build_object('joined', (select created_at from profiles where id = auth.uid()), 'songs', (select count(*) from posts where author = auth.uid() and audio <> '' and not removed), 'followers', (select count(*) from follows where followed = auth.uid()),
  'likes', (select count(*) from likes l join posts p on p.id = l.post where p.author = auth.uid() and l.author <> auth.uid()), 'plays', (select count(*) from artist_events where owner = auth.uid() and kind = 'play'), 'gigs', (select count(*) from gigs where author = auth.uid() and status = 'approved' and starts_at < now()),
  'collabs', (select count(*) from collab_members where member = auth.uid()), 'crowd', (select count(*) from tickets t join gigs g on g.id = t.gig where g.author = auth.uid() and t.used_at is not null), 'spotlights', (select count(*) from spotlight_submissions where artist = auth.uid() and status = 'featured')) $$;
do $do$ declare f text; begin foreach f in array array['charts(integer,boolean)','radar()','scout(text,text,text)','radio(text,boolean)','unveil(uuid)','universe()','stories()','wall_room()','playlist_can(uuid)','playlist_mine(uuid)','song_ok(uuid)','playlist_room()','playlist_all()','playlist_get(uuid)','passport()','career()'] loop execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f); end loop; end $do$;

-- Members can report wall notes and playlists too.
alter table public.flags drop constraint flags_kind_check; alter table public.flags add constraint flags_kind_check check (kind in ('person','message','group','comment','live','blind','dm','wall','playlist','event','eventchat','market','booking'));
do $do$ declare s text; a text; begin
 s := pg_get_functiondef('public.flag(text,uuid,text)'::regprocedure); a := $a$elsif what = 'blind' then$a$; if position(a in s) = 0 then raise exception 'flag changed'; end if;
 execute replace(s, a, $a$elsif what = 'wall' then select author, body into t, w from wall_notes where id = id_; elsif what = 'playlist' then select owner, title || ': ' || about into t, w from playlists where id = id_; elsif what = 'blind' then$a$);
 s := pg_get_functiondef('public.flag_remove(uuid)'::regprocedure); a := $a$elsif x.kind = 'blind' then$a$; if position(a in s) = 0 then raise exception 'flag_remove changed'; end if;
 execute replace(s, a, $a$elsif x.kind = 'wall' then delete from wall_notes where id = x.ref; elsif x.kind = 'playlist' then delete from playlists where id = x.ref; elsif x.kind = 'blind' then$a$); end $do$;
