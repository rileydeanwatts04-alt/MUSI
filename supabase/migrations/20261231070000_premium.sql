-- ===== musi+ memberships =====
create table public.tiers (id text primary key check (id in ('plus','artist')), name text not null check (length(name) between 1 and 40), tagline text not null default '' check (length(tagline) <= 160), benefits text[] not null default '{}' check (cardinality(benefits) <= 16), price integer not null check (price between 100 and 10000), selling boolean not null default true, updated_at timestamptz not null default now());
insert into tiers (id, name, tagline, benefits, price) values
('plus','musi+','Make Musi yours.', array['Animated purple musi+ badge by your name','Profile themes, colours and moving backgrounds','See how many people visit your profile','Musi stickers in chats and reactions on posts','Chat bubble and notification styles','Try new features first','Pin 3 posts to your profile','No adverts, even if Musi adds them one day'], 299),
('artist','musi+ Artist','For people putting music out.', array['Everything in musi+','Stats for visits, plays, followers, posts and gigs','Songs up to 50 MB, instead of 10 MB','Pin 6 posts and songs','Portfolio with releases, achievements and links','Posts only musi+ members can see','Tell your followers about a gig and make a share picture','Send in one song a month for Artist Spotlight'], 599);
create table public.billing_customers (member uuid not null references profiles(id) on delete cascade, live boolean not null, customer text not null unique, created_at timestamptz not null default now(), primary key (member, live));
create table public.subscriptions (id text primary key, member uuid not null references profiles(id) on delete cascade, tier text not null references tiers(id), next_tier text references tiers(id), status text not null, amount integer not null default 0, currency text not null default 'gbp', period_start timestamptz, period_end timestamptz, cancel_at_end boolean not null default false, live boolean not null, checked_at timestamptz not null default now(), created_at timestamptz not null default now());
create index on public.subscriptions (member);
create table public.entitlements (id uuid primary key default gen_random_uuid(), member uuid not null references profiles(id) on delete cascade, tier text not null references tiers(id), source text not null check (source in ('paid','gift')), subscription text unique references subscriptions(id) on delete cascade, until timestamptz, given_by uuid references profiles(id) on delete set null, reason text not null default '' check (length(reason) <= 200), ended_at timestamptz, created_at timestamptz not null default now());
create index on public.entitlements (member) where ended_at is null;
create index on public.entitlements (given_by);
create table public.subscription_history (id text primary key default gen_random_uuid()::text, member uuid not null references profiles(id) on delete cascade, kind text not null check (kind in ('started','paid','failed','changed','changing','cancelling','kept','ended','gifted','gift_ended')), tier text references tiers(id), amount integer, live boolean not null default true, created_at timestamptz not null default now());
create index on public.subscription_history (member, created_at desc);
create table public.profile_styles (member uuid primary key references profiles(id) on delete cascade, theme text not null default '', colour text not null default '', colours text[] not null default '{}', font text not null default '', frame text not null default '', bubble text not null default '', look text not null default '', bell text not null default '', headline text not null default '', releases jsonb not null default '[]', wins jsonb not null default '[]', links jsonb not null default '[]', updated_at timestamptz not null default now());
create table public.pins (member uuid not null references profiles(id) on delete cascade, post uuid not null references posts(id) on delete cascade, created_at timestamptz not null default now(), primary key (member, post));
create index on public.pins (post);
create table public.artist_events (kind text not null check (kind in ('visit','play','gig_view','gig_save','gig_ticket')), ref uuid not null, member uuid not null references profiles(id) on delete cascade, day date not null, owner uuid not null references profiles(id) on delete cascade, at timestamptz not null default now(), primary key (kind, ref, member, day));
create index on public.artist_events (owner, day);
create index on public.artist_events (member);
create table public.spotlight_submissions (id uuid primary key default gen_random_uuid(), artist uuid not null references profiles(id) on delete cascade, post uuid not null references posts(id) on delete cascade, pitch text not null check (length(trim(pitch)) between 10 and 500), month date not null, status text not null default 'pending' check (status in ('pending','featured','passed')), note text not null default '' check (length(note) <= 300), decided_by uuid references profiles(id) on delete set null, decided_at timestamptz, created_at timestamptz not null default now(), unique (artist, month));
create index on public.spotlight_submissions (post);
create index on public.spotlight_submissions (decided_by);
create table public.reactions (post uuid not null references posts(id) on delete cascade, member uuid not null default auth.uid() references profiles(id) on delete cascade, sticker text not null check (sticker in ('aww','cheer','sing','sleep','think','wave','wink','wow','yay')), created_at timestamptz not null default now(), primary key (post, member));
create index on public.reactions (member);
create table public.early_features (id text primary key, title text not null, about text not null, stage text not null default 'early' check (stage in ('off','early','everyone')));
insert into early_features values ('autoplay','Keep playing','When a song ends in your feed, the next one starts by itself.','early');
create table public.gig_shouts (gig uuid primary key references gigs(id) on delete cascade, member uuid not null references profiles(id) on delete cascade, sent integer not null, created_at timestamptz not null default now());
create index on public.gig_shouts (member);
alter table likes add column created_at timestamptz; alter table likes alter column created_at set default now();
alter table posts add column plus_only boolean not null default false;
alter table notifications drop constraint notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in ('like','comment','follow','gig','idea','collab','live','mod','group','plus'));

-- Admins and the founder have everything free. Everyone else needs a paid or gifted membership that is still running.
create function public.tier_of(who uuid) returns text language sql stable security definer set search_path to 'public' as $$
 select case when exists (select 1 from profiles where id = who and role in ('admin','founder')) then 'artist'
  else coalesce((select tier from entitlements where member = who and ended_at is null and (until is null or until > now()) order by (tier = 'artist') desc limit 1), '') end $$;
create function public.plus(p profiles) returns text language sql stable security definer set search_path to 'public' as $$ select case when p.official then '' else tier_of(p.id) end $$;
create function public.bubble(p profiles) returns text language sql stable security definer set search_path to 'public' as $$ select coalesce((select bubble from profile_styles where member = p.id and bubble <> '' and tier_of(p.id) <> ''), '') $$;
create function public.post_shut(p uuid) returns boolean language sql stable security definer set search_path to 'public' as $$ select exists (select 1 from posts where id = p and plus_only and author is distinct from auth.uid()) and tier_of(auth.uid()) = '' $$;

-- Row level security: read rules only. Every change goes through the checked functions below or the payment service.
do $$ declare t text; begin foreach t in array array['tiers','billing_customers','subscriptions','entitlements','subscription_history','profile_styles','pins','artist_events','spotlight_submissions','reactions','early_features','gig_shouts'] loop
 execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t); end loop; end $$;
grant select on tiers, subscriptions, entitlements, subscription_history, spotlight_submissions, reactions, early_features to authenticated;
grant insert (post, sticker), delete on reactions to authenticated;
create policy see on tiers for select to authenticated using (true);
create policy see on early_features for select to authenticated using (true);
create policy see on subscriptions for select to authenticated using (member = (select auth.uid()) or (select is_admin()));
create policy see on entitlements for select to authenticated using (member = (select auth.uid()) or (select is_admin()));
create policy see on subscription_history for select to authenticated using (member = (select auth.uid()) or (select is_admin()));
create policy see on spotlight_submissions for select to authenticated using (artist = (select auth.uid()) or (select is_admin()));
create policy see on reactions for select to authenticated using (not blocked_with(member) and not post_shut(post));
create policy react on reactions for insert to authenticated with check (member = (select auth.uid()) and active() and tier_of((select auth.uid())) <> '' and not post_blocked(post) and not post_shut(post));
create policy unreact on reactions for delete to authenticated using (member = (select auth.uid()));
create policy members_only on posts as restrictive for select to authenticated using (not plus_only or author = (select auth.uid()) or (select tier_of(auth.uid())) <> '');
create policy members_only_add on posts as restrictive for insert to authenticated with check (not plus_only or (select tier_of(auth.uid())) = 'artist');
create policy members_only on comments as restrictive for select to authenticated using (not post_shut(post));
create policy members_only_add on comments as restrictive for insert to authenticated with check (not post_shut(post));
create policy members_only_add on likes as restrictive for insert to authenticated with check (not post_shut(post));

-- Longer songs live in their own store that only artist members can add to.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('tracks','tracks',true,52428800,array['audio/mpeg','audio/mp4','audio/aac','audio/wav','audio/webm','audio/ogg']);
create policy tracks_add on storage.objects for insert to authenticated with check (bucket_id = 'tracks' and (storage.foldername(name))[1] = (select auth.uid())::text and active() and (select tier_of(auth.uid())) = 'artist');
create policy tracks_see on storage.objects for select to authenticated using (bucket_id = 'tracks' and ((storage.foldername(name))[1] = (select auth.uid())::text or is_admin()));
create policy tracks_remove on storage.objects for delete to authenticated using (bucket_id = 'tracks' and ((storage.foldername(name))[1] = (select auth.uid())::text or is_admin()));
do $$ declare c text; begin select conname into c from pg_constraint where conrelid = 'posts'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%audio%'; execute format('alter table posts drop constraint %I', c); end $$;
alter table posts add constraint posts_audio_check check (audio = '' or (audio ~ '^(tracks/)?[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{2,4}$' and starts_with(regexp_replace(audio, '^tracks/', ''), author::text || '/')));

-- Stickers in chat are for members. They are stored as [[sticker:name]].
create function public.sticker_check() returns trigger language plpgsql security definer set search_path to 'public' as $$ begin
 if new.body like '%[[sticker:%' then
  if new.body !~ '^\[\[sticker:(aww|cheer|sing|sleep|think|wave|wink|wow|yay)\]\]$' then raise exception 'Unknown sticker'; end if;
  if tier_of(new.author) = '' then raise exception 'Stickers are part of musi+'; end if; end if; return new; end $$;
create trigger sticker_check before insert on group_messages for each row execute function sticker_check();
create or replace function public.group_play(g uuid, p uuid) returns void language plpgsql security definer set search_path to 'public' as $function$ declare r text := group_role(g); k text; begin
 select kind into k from groups where id = g; if r is null or (k = 'community' and r = 'member') then raise exception 'Only the people running this community can start a listening party'; end if;
 if p is not null and not exists (select 1 from posts where id = p and audio <> '' and not removed and not plus_only and not blocked_with(author)) then raise exception 'Pick a post with music in it that everyone can hear'; end if;
 update groups set playing = p, playing_at = (case when p is null then null else now() + interval '5 seconds' end) where id = g; end $function$;

create function public.my_premium() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$ declare me uuid := auth.uid(); t text := tier_of(auth.uid()); begin
 if me is null then raise exception 'Sign in first'; end if;
 return jsonb_build_object('tier', t, 'free', (select role in ('admin','founder') from profiles where id = me),
  'gift', (select jsonb_build_object('tier', tier, 'until', until) from entitlements where member = me and source = 'gift' and ended_at is null and (until is null or until > now()) order by (tier='artist') desc, until desc nulls first limit 1),
  'sub', (select jsonb_build_object('tier', tier, 'next', next_tier, 'status', status, 'amount', amount, 'ends', period_end, 'cancelling', cancel_at_end, 'live', live) from subscriptions where member = me and status not in ('canceled','incomplete_expired','incomplete') order by live desc, created_at desc limit 1),
  'style', case when t <> '' then (select to_jsonb(s) - 'member' - 'updated_at' from profile_styles s where member = me) end,
  'pins', coalesce((select jsonb_agg(post) from pins where member = me), '[]'),
  'early', coalesce((select jsonb_agg(id) from early_features where stage = 'everyone' or (stage = 'early' and t <> '')), '[]')); end $$;

create function public.save_style(j jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
declare me uuid := auth.uid(); t text := tier_of(auth.uid()); k text; e jsonb; o profile_styles; begin
 if t = '' or not active() then raise exception 'That’s part of musi+'; end if;
 if jsonb_typeof(j) is distinct from 'object' or pg_column_size(j) > 20000 then raise exception 'That’s too much to save'; end if;
 for k in select jsonb_object_keys(j) loop
  if k not in ('theme','colour','colours','font','frame','bubble','look','bell','headline','releases','wins','links') then raise exception 'Unknown setting'; end if;
  if k in ('colours','font','frame','headline','releases','wins','links') and t <> 'artist' then raise exception 'That’s part of musi+ Artist'; end if; end loop;
 if j->>'theme' in ('stage','vinyl','custom') and t <> 'artist' then raise exception 'That theme is part of musi+ Artist'; end if;
 insert into profile_styles (member) values (me) on conflict do nothing; select * into o from profile_styles where member = me for update;
 o.theme := coalesce(j->>'theme', o.theme); o.colour := coalesce(j->>'colour', o.colour); o.font := coalesce(j->>'font', o.font); o.frame := coalesce(j->>'frame', o.frame); o.bubble := coalesce(j->>'bubble', o.bubble); o.look := coalesce(j->>'look', o.look); o.bell := coalesce(j->>'bell', o.bell); o.headline := coalesce(trim(j->>'headline'), o.headline);
 if j ? 'colours' then o.colours := array(select jsonb_array_elements_text(j->'colours')); end if;
 o.releases := coalesce(j->'releases', o.releases); o.wins := coalesce(j->'wins', o.wins); o.links := coalesce(j->'links', o.links);
 if o.theme not in ('','aurora','velvet','stardust','neon','gold','ocean','stage','vinyl','custom') or o.colour not in ('','violet','rose','sky','mint','amber','coral') or o.font not in ('','serif','mono','wide') or o.frame not in ('','glow','spin','gold') or o.bubble not in ('','aurora','gold','neon','rose') or o.look not in ('','aurora','velvet','gold') or o.bell not in ('','glow','bounce','neon') then raise exception 'Unknown style'; end if;
 if cardinality(o.colours) not in (0,2) or exists (select 1 from unnest(o.colours) c where c is null or c !~ '^#[0-9a-f]{6}$') then raise exception 'Pick two colours'; end if;
 if length(o.headline) > 100 then raise exception 'Keep the headline under 100 letters'; end if;
 if jsonb_typeof(o.releases) <> 'array' or jsonb_typeof(o.wins) <> 'array' or jsonb_typeof(o.links) <> 'array' or jsonb_array_length(o.releases) > 12 or jsonb_array_length(o.wins) > 12 or jsonb_array_length(o.links) > 6 then raise exception 'That’s too many'; end if;
 for e in select x from jsonb_array_elements(o.releases || o.wins || o.links) x loop
  if jsonb_typeof(e) <> 'object' or length(coalesce(trim(e->>'title'),'')) not between 1 and 80 or coalesce(e->>'year','') !~ '^(\d{4})?$' or length(coalesce(e->>'kind','')) > 20 or (coalesce(e->>'url','') <> '' and (e->>'url' !~ '^https://[^\s"<>]+$' or length(e->>'url') > 300)) then raise exception 'Give each one a title. Links must start with https://'; end if; end loop;
 for e in select x from jsonb_array_elements(o.links) x loop if coalesce(e->>'url','') = '' then raise exception 'Add an https:// address to each link'; end if; end loop;
 if unkind(o.headline || ' ' || coalesce((select string_agg(concat_ws(' ', x->>'title', x->>'kind'), ' . ') from jsonb_array_elements(o.releases || o.wins || o.links) x), '')) then raise exception 'That includes words that aren’t allowed on Musi. Please change it and try again.'; end if;
 update profile_styles set theme=o.theme, colour=o.colour, colours=o.colours, font=o.font, frame=o.frame, bubble=o.bubble, look=o.look, bell=o.bell, headline=o.headline, releases=o.releases, wins=o.wins, links=o.links, updated_at=now() where member = me; end $$;

-- What a visitor sees. Styles and the portfolio only show while the membership is running.
create function public.profile_extras(who uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$ declare t text := tier_of(who); mine text := tier_of(auth.uid()); r jsonb; begin
 if auth.uid() is null or blocked_with(who) then return '{}'; end if;
 select jsonb_build_object('tier', t,
  'style', case when t <> '' then (select jsonb_build_object('theme', case when t = 'artist' or theme not in ('stage','vinyl','custom') then theme else '' end, 'colour', colour) || case when t = 'artist' then jsonb_build_object('colours', colours, 'font', font, 'frame', frame) else '{}' end from profile_styles where member = who) end,
  'portfolio', case when t = 'artist' then (select jsonb_build_object('headline', headline, 'releases', releases, 'wins', wins, 'links', links) from profile_styles where member = who and (headline <> '' or releases <> '[]' or wins <> '[]' or links <> '[]')) end,
  'pins', coalesce((select jsonb_agg(post) from (select x.post from pins x join posts p on p.id = x.post and not p.removed and (not p.plus_only or mine <> '' or who = auth.uid()) where x.member = who order by x.created_at desc limit (case t when 'artist' then 6 when 'plus' then 3 else 1 end)) q), '[]'),
  'locked', case when mine = '' and who <> auth.uid() then (select count(*) from posts where author = who and plus_only and not removed) else 0 end,
  'spotlight', (select to_char(max(month), 'FMMonth YYYY') from spotlight_submissions where artist = who and status = 'featured')) into r; return r; end $$;
create function public.pin_post(p uuid, on_ boolean) returns void language plpgsql security definer set search_path to 'public' as $$ declare me uuid := auth.uid(); room int := case tier_of(auth.uid()) when 'artist' then 6 when 'plus' then 3 else 1 end; begin
 if not active() then raise exception 'Sign in first'; end if; perform pg_advisory_xact_lock(hashtext('pin' || me));
 if not on_ then delete from pins where member = me and post = p; return; end if;
 if not exists (select 1 from posts where id = p and author = me and not removed) then raise exception 'You can pin your own posts'; end if;
 if (select count(*) from pins where member = me and post <> p) >= room then raise exception '%', case room when 1 then 'You can pin 1 post. musi+ lets you pin 3.' when 3 then 'You can pin 3 posts. musi+ Artist lets you pin 6.' else 'You can pin 6 posts. Unpin one first.' end; end if;
 insert into pins (member, post) values (me, p) on conflict do nothing; end $$;

-- Counting. One person counts once a day, and your own visits and plays never count.
create function public.track(what text, refs uuid[]) returns void language plpgsql security definer set search_path to 'public' as $$ declare me uuid := auth.uid(); d date := (now() at time zone 'Europe/London')::date; begin
 if me is null or not active() or refs is null or cardinality(refs) > 50 then return; end if;
 insert into artist_events (kind, ref, member, day, owner) select what, x.ref, me, d, x.owner from (
  select id as ref, id as owner from profiles where what = 'visit' and id = any (refs)
  union all select id, author from posts where what = 'play' and id = any (refs) and audio <> '' and not removed and not post_shut(id)
  union all select id, author from gigs where what in ('gig_view','gig_save','gig_ticket') and id = any (refs) and status = 'approved') x
  where x.owner <> me and not blocked_with(x.owner) on conflict do nothing; end $$;
create function public.my_insights(days integer) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare me uuid := auth.uid(); t text := tier_of(auth.uid()); z text := 'Europe/London'; b date := (now() at time zone 'Europe/London')::date; a date; r jsonb; begin
 if t = '' then raise exception 'That’s part of musi+'; end if; days := least(greatest(coalesce(days,30),7),90); a := b - days + 1;
 select jsonb_build_object('tier', t, 'days', days,
  'visits', (select count(*) from artist_events where owner = me and kind = 'visit' and day >= a), 'visits_before', (select count(*) from artist_events where owner = me and kind = 'visit' and day >= a - days and day < a),
  'people', (select count(distinct member) from artist_events where owner = me and kind = 'visit' and day >= a),
  'followers_visiting', (select count(distinct e.member) from artist_events e join follows f on f.follower = e.member and f.followed = me where e.owner = me and e.kind = 'visit' and e.day >= a),
  'who', case when (select count(distinct member) from artist_events where owner = me and kind = 'visit' and day >= a) >= 5 then (select jsonb_agg(jsonb_build_object('name', tag, 'n', n)) from (select tag, count(distinct e.member) n from artist_events e join profiles p on p.id = e.member, unnest(p.tags) tag where e.owner = me and e.kind = 'visit' and e.day >= a group by tag order by 2 desc limit 6) q) end,
  'daily', (select jsonb_agg(jsonb_build_object('day', d, 'visits', (select count(*) from artist_events where owner = me and kind = 'visit' and day = d)) || case when t = 'artist' then jsonb_build_object(
    'plays', (select count(*) from artist_events where owner = me and kind = 'play' and day = d),
    'followers', (select count(*) from follows where followed = me and (created_at at time zone z)::date = d),
    'likes', (select count(*) from likes l join posts p on p.id = l.post where p.author = me and l.author <> me and (l.created_at at time zone z)::date = d),
    'comments', (select count(*) from comments c join posts p on p.id = c.post where p.author = me and c.author <> me and (c.created_at at time zone z)::date = d)) else '{}' end order by d) from (select generate_series(a, b, interval '1 day')::date as d) g)) into r;
 if t <> 'artist' then return r; end if;
 return r || jsonb_build_object('followers', (select count(*) from follows where followed = me),
  'followers_before', (select count(*) from follows where followed = me and (created_at at time zone z)::date >= a - days and (created_at at time zone z)::date < a),
  'plays_before', (select count(*) from artist_events where owner = me and kind = 'play' and day >= a - days and day < a),
  'top', coalesce((select jsonb_agg(q) from (select p.id, left(p.body, 90) as body, p.audio <> '' as song, (select count(*) from likes where post = p.id and author <> me) as likes, (select count(*) from comments where post = p.id and author <> me) as comments, (select count(*) from artist_events where kind = 'play' and ref = p.id) as plays from posts p where p.author = me and not p.removed order by (select count(*) from likes where post = p.id and author <> me) + 2 * (select count(*) from comments where post = p.id and author <> me) + (select count(*) from artist_events where kind = 'play' and ref = p.id) desc, p.created_at desc limit 5) q), '[]'),
  'week', (select jsonb_agg(n order by w) from (select w, (select count(*) from (select at from artist_events where owner = me and kind in ('visit','play') and day >= a union all select l.created_at from likes l join posts p on p.id = l.post where p.author = me and l.author <> me and (l.created_at at time zone z)::date >= a union all select c.created_at from comments c join posts p on p.id = c.post where p.author = me and c.author <> me and (c.created_at at time zone z)::date >= a) x where extract(isodow from x.at at time zone z) = w) n from generate_series(1,7) w) q),
  'gigs', coalesce((select jsonb_agg(q) from (select g.id, g.title, g.starts_at, (select count(*) from artist_events where kind = 'gig_view' and ref = g.id) as views, (select count(*) from artist_events where kind = 'gig_save' and ref = g.id) as saves, (select count(*) from artist_events where kind = 'gig_ticket' and ref = g.id) + (select count(*) from tickets where gig = g.id) as tickets from gigs g where g.author = me and g.status = 'approved' order by g.starts_at desc limit 8) q), '[]')); end $$;

create function public.gig_shout(g uuid) returns integer language plpgsql security definer set search_path to 'public' as $$ declare me uuid := auth.uid(); x gigs; n int; begin
 if tier_of(me) <> 'artist' or not active() then raise exception 'That’s part of musi+ Artist'; end if; perform pg_advisory_xact_lock(hashtext('shout' || me));
 select * into x from gigs where id = g and author = me and status = 'approved' and starts_at > now(); if x.id is null then raise exception 'Pick one of your approved gigs that hasn’t happened yet'; end if;
 if exists (select 1 from gig_shouts where gig = g) then raise exception 'Your followers have already been told about this one'; end if;
 if (select count(*) from gig_shouts where member = me and created_at > now() - interval '7 days') >= 2 then raise exception 'You can do this twice a week, so your followers don’t get too many'; end if;
 insert into notifications (recipient, kind, body) select f.follower, 'gig', left((select name from profiles where id = me), 40) || ' has a gig: ' || left(x.title, 100) || ' at ' || left(x.venue, 80) || ', ' || to_char(x.starts_at at time zone 'Europe/London', 'FMDD FMMonth') from follows f where f.followed = me and not blocked_with(f.follower); get diagnostics n = row_count;
 insert into gig_shouts (gig, member, sent) values (g, me, n); return n; end $$;

create function public.spotlight_send(p uuid, words text) returns void language plpgsql security definer set search_path to 'public' as $$ begin
 if tier_of(auth.uid()) <> 'artist' or not active() then raise exception 'Sending a song is part of musi+ Artist'; end if;
 if not exists (select 1 from posts where id = p and author = auth.uid() and audio <> '' and not removed and not plus_only) then raise exception 'Pick one of your own songs that everyone can hear'; end if;
 if unkind(words) then raise exception 'That includes words that aren’t allowed on Musi. Please change it and try again.'; end if;
 insert into spotlight_submissions (artist, post, pitch, month) values (auth.uid(), p, trim(words), date_trunc('month', now() at time zone 'Europe/London')::date);
 exception when unique_violation then raise exception 'You’ve already sent a song this month. You can send another next month.'; end $$;
create function public.spotlight_decide(s uuid, pick boolean, words text) returns void language plpgsql security definer set search_path to 'public' as $$ declare x spotlight_submissions; begin
 if not is_admin() then raise exception 'Only admins can choose artists'; end if;
 select * into x from spotlight_submissions where id = s for update; if x.id is null then raise exception 'That song is no longer there'; end if;
 if x.artist = auth.uid() then raise exception 'Ask another admin to review your own song'; end if;
 update spotlight_submissions set status = case when pick then 'featured' else 'passed' end, note = coalesce(trim(words),''), decided_by = auth.uid(), decided_at = now() where id = s;
 insert into notifications (recipient, kind, body) values (x.artist, 'plus', case when pick then 'You’re in Artist Spotlight! Have a look on Discover.' else 'Your song wasn’t picked for Artist Spotlight this time. You can send another next month.' end || case when coalesce(trim(words),'') <> '' then ' “' || left(trim(words),300) || '”' else '' end); end $$;
create function public.spotlight() returns table (id uuid, artist uuid, name text, avatar text, plus text, post uuid, body text, audio text, note text, month date) language sql stable security definer set search_path to 'public' as $$
 select s.id, s.artist, f.name, f.avatar, tier_of(f.id), p.id, p.body, p.audio, s.note, s.month from spotlight_submissions s join profiles f on f.id = s.artist join posts p on p.id = s.post and not p.removed and not p.plus_only where auth.uid() is not null and s.status = 'featured' and not blocked_with(s.artist) and (f.banned_until is null or f.banned_until < now()) order by s.month desc, s.decided_at desc limit 24 $$;

-- ===== Admin tools =====
create function public.gift_premium(who uuid, level text, days integer, why text) returns void language plpgsql security definer set search_path to 'public' as $$ begin
 if not is_admin() then raise exception 'Only admins can give memberships'; end if; if level not in ('plus','artist') or (days is not null and days not between 1 and 730) then raise exception 'Pick a plan and how long'; end if;
 if not exists (select 1 from profiles where id = who and not official and role = 'member') then raise exception 'Pick a member. Admins already have everything free.'; end if;
 update entitlements set ended_at = now() where member = who and source = 'gift' and ended_at is null;
 insert into entitlements (member, tier, source, until, given_by, reason) values (who, level, 'gift', now() + make_interval(days => days), auth.uid(), left(coalesce(trim(why),''),200));
 insert into subscription_history (member, kind, tier) values (who, 'gifted', level);
 insert into notifications (recipient, kind, body) values (who, 'plus', 'The Musi team gave you ' || (select name from tiers where id = level) || ' for free' || case when days is null then '' else ' for ' || days || case when days = 1 then ' day' else ' days' end end || '. Enjoy!'); end $$;
create function public.end_gift(who uuid) returns void language plpgsql security definer set search_path to 'public' as $$ declare l text; begin
 if not is_admin() then raise exception 'Only admins can do that'; end if;
 update entitlements set ended_at = now() where member = who and source = 'gift' and ended_at is null returning tier into l; if l is null then raise exception 'They don’t have a gifted membership'; end if;
 insert into subscription_history (member, kind, tier) values (who, 'gift_ended', l); insert into notifications (recipient, kind, body) values (who, 'plus', 'Your free musi+ membership has ended.'); end $$;
create function public.edit_tier(t text, j jsonb) returns void language plpgsql security definer set search_path to 'public' as $$ begin
 if not is_admin() then raise exception 'Only admins can change plans'; end if;
 if (j ? 'price' or j ? 'selling') and not is_founder() then raise exception 'Only the founder can change prices or stop sales'; end if;
 update tiers set name = coalesce(trim(j->>'name'), name), tagline = coalesce(trim(j->>'tagline'), tagline), benefits = case when j ? 'benefits' then array(select trim(x) from jsonb_array_elements_text(j->'benefits') x where trim(x) <> '') else benefits end, price = coalesce((j->>'price')::int, price), selling = coalesce((j->>'selling')::boolean, selling), updated_at = now() where id = t; end $$;
create function public.edit_early(f text, s text) returns void language plpgsql security definer set search_path to 'public' as $$ begin if not is_admin() then raise exception 'Only admins can do that'; end if; update early_features set stage = s where id = f; end $$;
create function public.premium_admin() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$ begin
 if not is_admin() then raise exception 'Admins only'; end if;
 return jsonb_build_object(
  'plus', (select count(*) from subscriptions where live and tier = 'plus' and status in ('active','trialing')), 'artist', (select count(*) from subscriptions where live and tier = 'artist' and status in ('active','trialing')),
  'monthly', (select coalesce(sum(amount),0) from subscriptions where live and status in ('active','trialing') and not cancel_at_end), 'late', (select count(*) from subscriptions where live and status in ('past_due','unpaid')), 'leaving', (select count(*) from subscriptions where live and cancel_at_end and status in ('active','trialing')),
  'gifts', (select count(*) from entitlements where source = 'gift' and ended_at is null and (until is null or until > now())), 'new', (select count(*) from subscription_history where live and kind = 'started' and created_at > now() - interval '30 days'), 'ended', (select count(*) from subscription_history where live and kind = 'ended' and created_at > now() - interval '30 days'),
  'taken', (select coalesce(sum(amount),0) from subscription_history where live and kind = 'paid' and created_at > now() - interval '30 days'),
  'members', coalesce((select jsonb_agg(q) from (select p.id, p.name, s.tier, s.status, s.amount, s.period_end as ends, s.cancel_at_end as leaving, s.live, 'paid' as source, '' as reason, (select max(created_at) from subscription_history h where h.member = p.id and h.kind = 'paid') as paid_at from subscriptions s join profiles p on p.id = s.member where s.status not in ('incomplete','incomplete_expired') and (s.status <> 'canceled' or s.period_end > now() - interval '60 days')
    union all select p.id, p.name, e.tier, 'gift', 0, e.until, false, true, 'gift', concat_ws(' · ', nullif(e.reason,''), 'from ' || g.name), null from entitlements e join profiles p on p.id = e.member left join profiles g on g.id = e.given_by where e.source = 'gift' and e.ended_at is null and (e.until is null or e.until > now()) order by 2 limit 500) q), '[]'),
  'songs', coalesce((select jsonb_agg(q) from (select s.id, s.artist, f.name, s.pitch, s.month, s.status, s.note, p.body, p.audio from spotlight_submissions s join profiles f on f.id = s.artist join posts p on p.id = s.post order by (s.status = 'pending') desc, s.created_at desc limit 60) q), '[]')); end $$;

-- ===== Used only by the payment service =====
create function public.record_subscription(j jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
declare o subscriptions; n subscriptions; until_ timestamptz; good boolean; tn text; begin
 perform pg_advisory_xact_lock(hashtext(j->>'id')); select * into o from subscriptions where id = j->>'id';
 if o.id is not null and o.checked_at > (j->>'checked_at')::timestamptz then return; end if;
 if o.id is not null and o.member <> (j->>'member')::uuid then raise exception 'Subscription belongs to someone else'; end if;
 if not exists (select 1 from profiles where id = (j->>'member')::uuid) then return; end if;
 insert into subscriptions (id, member, tier, next_tier, status, amount, currency, period_start, period_end, cancel_at_end, live, checked_at)
 values (j->>'id', (j->>'member')::uuid, j->>'tier', nullif(j->>'next',''), j->>'status', (j->>'amount')::int, j->>'currency', (j->>'start')::timestamptz, (j->>'end')::timestamptz, (j->>'cancelling')::boolean, (j->>'live')::boolean, (j->>'checked_at')::timestamptz)
 on conflict (id) do update set tier=excluded.tier, next_tier=excluded.next_tier, status=excluded.status, amount=excluded.amount, currency=excluded.currency, period_start=excluded.period_start, period_end=excluded.period_end, cancel_at_end=excluded.cancel_at_end, checked_at=excluded.checked_at returning * into n;
 select name into tn from tiers where id = n.tier;
 -- Paid: until the period ends, plus three days in case news of the renewal is slow. Payment failed: a week to fix it. Test payments never unlock anything.
 good := n.live and n.status in ('active','trialing','past_due');
 until_ := case when n.status = 'past_due' then n.period_start + interval '7 days' when n.cancel_at_end then n.period_end else n.period_end + interval '3 days' end;
 if good then insert into entitlements (member, tier, source, subscription, until) values (n.member, n.tier, 'paid', n.id, until_) on conflict (subscription) do update set tier = excluded.tier, until = excluded.until, ended_at = null;
 else update entitlements set ended_at = now() where subscription = n.id and ended_at is null; end if;
 if n.status in ('active','trialing') and (o.id is null or o.status in ('incomplete')) then
  insert into subscription_history (member, kind, tier, live) values (n.member, 'started', n.tier, n.live);
  if n.live then insert into notifications (recipient, kind, body) values (n.member, 'plus', 'Welcome to ' || tn || '! Everything is unlocked.'); end if;
 elsif o.id is not null and o.tier <> n.tier then insert into subscription_history (member, kind, tier, live) values (n.member, 'changed', n.tier, n.live);
 elsif o.id is not null and n.next_tier is not null and o.next_tier is distinct from n.next_tier then insert into subscription_history (member, kind, tier, live) values (n.member, 'changing', n.next_tier, n.live); end if;
 if o.id is not null and n.status <> 'canceled' and o.cancel_at_end <> n.cancel_at_end then insert into subscription_history (member, kind, tier, live) values (n.member, case when n.cancel_at_end then 'cancelling' else 'kept' end, n.tier, n.live); end if;
 if o.id is not null and n.status in ('canceled','unpaid') and o.status not in ('canceled','unpaid','incomplete','incomplete_expired') then
  insert into subscription_history (member, kind, tier, live) values (n.member, 'ended', n.tier, n.live);
  if n.live then insert into notifications (recipient, kind, body) values (n.member, 'plus', 'Your ' || tn || ' membership has ended. Your music and posts are all still here.'); end if; end if; end $$;
create function public.record_payment(inv text, sub text, ok boolean, pence integer) returns void language plpgsql security definer set search_path to 'public' as $$ declare s subscriptions; n int; begin
 select * into s from subscriptions where id = sub; if s.id is null or (ok and pence = 0) then return; end if;
 insert into subscription_history (id, member, kind, tier, amount, live) values (inv || case when ok then ':paid' else ':failed' end, s.member, case when ok then 'paid' else 'failed' end, s.tier, pence, s.live) on conflict do nothing; get diagnostics n = row_count;
 if n = 1 and not ok and s.live then insert into notifications (recipient, kind, body) values (s.member, 'plus', 'Your musi+ payment didn’t go through. Update your card within 7 days to keep your membership.'); end if; end $$;
create function public.hook_secret(fresh text default null) returns text language plpgsql security definer set search_path to '' as $$ declare i uuid; begin
 if fresh is not null then select id into i from vault.secrets where name = 'musi_stripe_hook'; if i is null then perform vault.create_secret(fresh, 'musi_stripe_hook'); else perform vault.update_secret(i, fresh); end if; end if;
 return (select decrypted_secret from vault.decrypted_secrets where name = 'musi_stripe_hook'); end $$;

-- Deleting an account must not leave a card being charged.
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path to 'public' as $function$ begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 if is_founder() then raise exception 'The founder account runs Musi, so it can’t be deleted here'; end if;
 if exists (select 1 from subscriptions where member = auth.uid() and live and not cancel_at_end and status not in ('canceled','incomplete_expired','incomplete')) then raise exception 'Cancel your musi+ membership first, so you aren’t charged again. It’s on the musi+ page.'; end if;
 delete from auth.users where id = auth.uid(); end $function$;

do $$ declare f record; begin
 for f in select oid::regprocedure::text s, proname from pg_proc where pronamespace = 'public'::regnamespace and proname in ('tier_of','plus','bubble','post_shut','sticker_check','my_premium','save_style','profile_extras','pin_post','track','my_insights','gig_shout','spotlight_send','spotlight_decide','spotlight','gift_premium','end_gift','edit_tier','edit_early','premium_admin','record_subscription','record_payment','hook_secret') loop
  execute 'revoke all on function ' || f.s || ' from public, anon, authenticated';
  if f.proname in ('record_subscription','record_payment','hook_secret') then execute 'grant execute on function ' || f.s || ' to service_role'; elsif f.proname <> 'sticker_check' then execute 'grant execute on function ' || f.s || ' to authenticated'; end if; end loop; end $$;
