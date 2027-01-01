-- 9.7: spam limits, quicker database rules, a feed picked for each person, group notices and events, "I'm going" on gigs, asking to be verified, song alerts, a weekly round-up and numbers for admins.

-- 1. Nobody can choose when something was posted (a future date would sit at the top forever), and nobody can flood Musi.
create function public.pace() returns trigger language plpgsql security definer set search_path to 'public' as $$ declare me uuid := auth.uid(); n bigint; begin
 if me is null then return new; end if; new.created_at := now();
 execute format('select count(*) from %I where %I = $1 and created_at > now() - $2', tg_table_name, tg_argv[0]) into n using me, tg_argv[2]::interval;
 if n >= tg_argv[1]::int then raise exception 'You’re going a bit fast. Wait a moment and try again.'; end if;
 execute format('select count(*) from %I where %I = $1 and created_at > now() - interval ''1 day''', tg_table_name, tg_argv[0]) into n using me;
 if n >= tg_argv[3]::int then raise exception 'That’s the most you can do in one day. Come back tomorrow.'; end if; return new; end $$;
alter table public.reports add column created_at timestamptz not null default now();
create trigger pace before insert on public.posts for each row execute function public.pace('author', '5', '2 minutes', '60');
create trigger pace before insert on public.comments for each row execute function public.pace('author', '10', '1 minute', '400');
create trigger pace before insert on public.likes for each row execute function public.pace('author', '60', '1 minute', '2000');
create trigger pace before insert on public.follows for each row execute function public.pace('follower', '30', '1 minute', '400');
create trigger pace before insert on public.reports for each row execute function public.pace('author', '10', '10 minutes', '50');

-- 2. Indexes for looking things up by owner, and rules that check who you are once instead of once per row.
create index if not exists comments_author on public.comments (author, created_at desc); create index if not exists comments_post on public.comments (post, created_at);
create index if not exists entitlements_tier on public.entitlements (tier); create index if not exists gigs_author on public.gigs (author); create index if not exists group_visits_admin on public.group_visits (admin);
create index if not exists likes_author on public.likes (author, created_at desc); create index if not exists notifications_actor on public.notifications (actor); create index if not exists notifications_post on public.notifications (post);
create index if not exists posts_author on public.posts (author, created_at desc); create index if not exists reports_author on public.reports (author, created_at desc); create index if not exists follows_follower_at on public.follows (follower, created_at desc);
create index if not exists subscription_history_tier on public.subscription_history (tier); create index if not exists subscriptions_tier on public.subscriptions (tier); create index if not exists subscriptions_next_tier on public.subscriptions (next_tier);
alter policy own on public.profiles using (id = (select auth.uid())) with check (id = (select auth.uid()));
alter policy add on public.posts with check (author = (select auth.uid()) and (select active()) and not removed);
alter policy drop_own on public.posts using (author = (select auth.uid()));
alter policy members_only_add on public.posts with check (not plus_only or (select tier_of((select auth.uid()))) = 'artist');
alter policy members_only on public.posts using (not plus_only or author = (select auth.uid()) or (select tier_of((select auth.uid()))) <> '');
alter policy read on public.posts using (not removed or (select is_admin()));
alter policy add on public.likes with check (author = (select auth.uid()) and (select active()));
alter policy drop_own on public.likes using (author = (select auth.uid()));
alter policy add on public.comments with check (author = (select auth.uid()) and (select active()));
alter policy drop_own on public.comments using (author = (select auth.uid()) or (select is_admin()));
alter policy add on public.reports with check (author = (select auth.uid()) and (select active()) and not done);
alter policy read on public.gigs using (status = 'approved' or author = (select auth.uid()) or (select is_admin()));
alter policy add on public.gigs with check (author = (select auth.uid()) and (select active()));
alter policy edit on public.gigs using ((select is_admin()) or (author = (select auth.uid()) and (select active())));
alter policy remove on public.gigs using (author = (select auth.uid()) or (select is_admin()));
alter policy read on public.tickets using (holder = (select auth.uid()) or (select is_admin()) or exists (select 1 from gigs g where g.id = tickets.gig and g.author = (select auth.uid())));
alter policy add on public.follows with check (follower = (select auth.uid()) and (select active()));
alter policy drop_own on public.follows using (follower = (select auth.uid()));

-- 3. "For you". New posts first, lifted by people you follow, music you share and what others like. Runs as the person asking, so every privacy rule still applies.
create function public.feed_for_you(lim integer) returns setof uuid language sql stable set search_path to 'public' as $$
 with me as (select id, genres, location from profiles where id = auth.uid()), pool as (select id, author, created_at from posts where not removed order by created_at desc limit 300)
 select p.id from pool p join profiles a on a.id = p.author cross join me order by
  (case when exists (select 1 from follows where follower = me.id and followed = p.author) then 2.5 else 0 end) + (case when a.genres && me.genres then 1.2 else 0 end)
  + (case when town_key(a.location) <> '' and town_key(a.location) = town_key(me.location) then 0.8 else 0 end)
  + (case when exists (select 1 from likes k join posts o on o.id = k.post where k.author = me.id and o.author = p.author and k.created_at > now() - interval '30 days') then 1.2 else 0 end)
  + (case when p.author = me.id and p.created_at > now() - interval '1 hour' then 50 else 0 end)
  + 0.7 * ln(1 + (select count(*) from likes where post = p.id and author <> p.author) + 2 * (select count(distinct author) from comments where post = p.id and author <> p.author))
  - extract(epoch from now() - p.created_at) / 86400 desc, p.created_at desc limit least(greatest(coalesce(lim, 15), 1), 150) $$;

-- 4. Groups: a pinned notice, events, and a featured spot chosen by admins.
alter table public.groups add column notice text not null default '' check (length(notice) <= 500), add column notice_at timestamptz, add column featured boolean not null default false;
create table public.group_events (id uuid primary key default gen_random_uuid(), grp uuid not null references public.groups(id) on delete cascade, maker uuid not null references public.profiles(id) on delete cascade, title text not null check (length(title) between 2 and 80), about text not null default '' check (length(about) <= 500), place text not null default '' check (length(place) <= 120), starts_at timestamptz not null, created_at timestamptz not null default now());
create table public.group_event_going (event uuid not null references public.group_events(id) on delete cascade, member uuid not null references public.profiles(id) on delete cascade, primary key (event, member));
create index group_events_grp on public.group_events (grp, starts_at); create index group_events_maker on public.group_events (maker); create index group_event_going_member on public.group_event_going (member);
create trigger keep_kind before insert on public.group_events for each row execute function public.keep_kind('title', 'about', 'place');
create trigger keep_kind_notice before update of notice on public.groups for each row execute function public.keep_kind('notice');
create function public.group_tell(g uuid, words text) returns void language sql security definer set search_path to 'public' as $$ insert into notifications (recipient, actor, kind, body, grp) select m.member, auth.uid(), 'group', left(words, 300), g from group_members m where m.grp = g and not m.banned and m.member <> auth.uid() and not blocked_with(m.member) limit 1000 $$;
create function public.group_board(g uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$ begin
 if group_role(g) is null then raise exception 'Join this group first'; end if;
 return (select jsonb_build_object('notice', x.notice, 'notice_at', x.notice_at, 'featured', x.featured, 'events', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'title', e.title, 'about', e.about, 'place', e.place, 'starts_at', e.starts_at, 'by', p.name, 'mine', e.maker = auth.uid(), 'going', (select count(*) from group_event_going w where w.event = e.id), 'me', exists (select 1 from group_event_going w where w.event = e.id and w.member = auth.uid())) order by e.starts_at)
  from (select * from group_events where grp = g and starts_at > now() - interval '3 hours' order by starts_at limit 20) e join profiles p on p.id = e.maker), '[]')) from groups x where x.id = g); end $$;
create function public.group_notice(g uuid, words text) returns void language plpgsql security definer set search_path to 'public' as $$ declare w text := trim(coalesce(words, '')); was groups; begin
 if not active() or coalesce(group_role(g), '') not in ('owner', 'mod') then raise exception 'Only the owner and helpers can do that'; end if; select * into was from groups where id = g; if was.notice = w then return; end if;
 if w <> '' and was.notice_at > now() - interval '1 minute' then raise exception 'You’ve only just changed it. Wait a minute.'; end if;
 update groups set notice = w, notice_at = case when w = '' then notice_at else now() end where id = g;
 if w <> '' then perform group_tell(g, 'put up a notice in ' || was.name || ': ' || left(w, 160)); end if; end $$;
create function public.group_event_add(g uuid, title_ text, about_ text, place_ text, at_ timestamptz) returns uuid language plpgsql security definer set search_path to 'public' as $$ declare i uuid; n text; begin
 if not active() or coalesce(group_role(g), '') not in ('owner', 'mod') then raise exception 'Only the owner and helpers can add events'; end if;
 if at_ is null or at_ < now() or at_ > now() + interval '2 years' then raise exception 'Pick a day and time that’s still to come'; end if;
 if (select count(*) from group_events where grp = g and created_at > now() - interval '1 day') >= 10 then raise exception 'That’s the most events you can add in one day'; end if;
 insert into group_events (grp, maker, title, about, place, starts_at) values (g, auth.uid(), trim(title_), trim(coalesce(about_, '')), trim(coalesce(place_, '')), at_) returning id into i; insert into group_event_going values (i, auth.uid());
 select name into n from groups where id = g; perform group_tell(g, 'added an event in ' || n || ': ' || trim(title_)); return i; end $$;
create function public.group_event_go(e uuid, on_ boolean) returns void language plpgsql security definer set search_path to 'public' as $$ begin
 if not active() or not exists (select 1 from group_events x where x.id = e and group_role(x.grp) in ('owner', 'mod', 'member')) then raise exception 'Join this group first'; end if;
 if on_ then insert into group_event_going values (e, auth.uid()) on conflict do nothing; else delete from group_event_going where event = e and member = auth.uid(); end if; end $$;
create function public.group_event_drop(e uuid) returns void language plpgsql security definer set search_path to 'public' as $$ begin
 delete from group_events x where x.id = e and active() and (x.maker = auth.uid() and group_role(x.grp) is not null or group_role(x.grp) in ('owner', 'mod', 'staff')); if not found then raise exception 'You can’t remove that'; end if; end $$;
create function public.group_feature(g uuid, on_ boolean) returns void language plpgsql security definer set search_path to 'public' as $$ begin
 if not is_admin() then raise exception 'Only admins can do that'; end if; update groups set featured = coalesce(on_, false) where id = g and kind = 'community' and not private; if not found then raise exception 'Only open communities can be featured'; end if; end $$;
-- A group that goes private stops being featured.
create function public.group_unfeature() returns trigger language plpgsql set search_path to 'public' as $$ begin if new.private then new.featured := false; end if; return new; end $$;
create trigger unfeature before update of private on public.groups for each row execute function public.group_unfeature();
create function public.group_picks() returns jsonb language sql stable security definer set search_path to 'public' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'about', q.about, 'topic', q.topic, 'members', q.m, 'featured', q.featured, 'busy', q.t > 0) order by q.featured desc, q.t desc, q.m desc), '[]') from (select g.*, (select count(*) from group_members x where x.grp = g.id and not x.banned) m, (select count(distinct author) from group_messages z where z.grp = g.id and z.created_at > now() - interval '7 days') t
  from groups g where active() and g.kind = 'community' and not g.private and fine(g.owner) and (is_admin() or not exists (select 1 from group_members x where x.grp = g.id and x.member = auth.uid())) order by g.featured desc, t desc, m desc limit 30) q $$;

-- 5. Gigs: who's going, and a reminder on the day.
create table public.gig_going (gig uuid not null references public.gigs(id) on delete cascade, member uuid not null references public.profiles(id) on delete cascade, told boolean not null default false, created_at timestamptz not null default now(), primary key (gig, member));
create index gig_going_member on public.gig_going (member, created_at desc);
create function public.gig_go(g uuid, on_ boolean) returns void language plpgsql security definer set search_path to 'public' as $$ begin
 if not active() then raise exception 'Sign in first'; end if; if not on_ then delete from gig_going where gig = g and member = auth.uid(); return; end if;
 if (select count(*) from gig_going where member = auth.uid() and created_at > now() - interval '1 day') >= 100 then raise exception 'That’s the most you can do in one day. Come back tomorrow.'; end if;
 insert into gig_going (gig, member) select id, auth.uid() from gigs where id = g and status = 'approved' and starts_at > now() - interval '4 hours' and not blocked_with(author) on conflict do nothing;
 if not exists (select 1 from gig_going where gig = g and member = auth.uid()) then raise exception 'That gig isn’t on any more'; end if; end $$;
-- Only names of people you follow are shown. Everyone else is just a number.
create function public.gig_crowd(gigs_ uuid[]) returns jsonb language sql stable security definer set search_path to 'public' as $$
 select coalesce(jsonb_object_agg(g.id, jsonb_build_object('n', (select count(*) from gig_going w where w.gig = g.id), 'me', exists (select 1 from gig_going w where w.gig = g.id and w.member = auth.uid()), 'mates', coalesce((select jsonb_agg(f.name) from (select p.name from gig_going w join follows o on o.followed = w.member and o.follower = auth.uid() join profiles p on p.id = w.member where w.gig = g.id and fine(w.member) order by p.name limit 3) f), '[]'))), '{}') from gigs g where active() and g.status = 'approved' and g.id = any (gigs_[1:200]) $$;

-- 6. Asking to be verified. Only an admin can say yes.
create table public.verify_asks (member uuid primary key references public.profiles(id) on delete cascade, known_as text not null check (length(known_as) between 2 and 80), why text not null check (length(why) between 10 and 600), link text not null check (link ~ '^https://[^\s<>"]{4,}$' and length(link) <= 300), status text not null default 'waiting' check (status in ('waiting', 'yes', 'no')), note text not null default '' check (length(note) <= 200), decided_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now(), decided_at timestamptz);
create index verify_asks_status on public.verify_asks (status, created_at); create index verify_asks_by on public.verify_asks (decided_by);
create function public.verify_mine() returns jsonb language sql stable security definer set search_path to 'public' as $$ select jsonb_build_object('verified', 'verified' = any (p.badges), 'status', coalesce(v.status, ''), 'note', coalesce(v.note, ''), 'again', case when v.status = 'no' then v.decided_at + interval '30 days' end) from profiles p left join verify_asks v on v.member = p.id where p.id = auth.uid() $$;
create function public.verify_ask(known text, why_ text, link_ text) returns void language plpgsql security definer set search_path to 'public' as $$ declare me uuid := auth.uid(); v verify_asks; begin
 if not active() then raise exception 'Sign in first'; end if; if exists (select 1 from profiles where id = me and 'verified' = any (badges)) then raise exception 'You’re already verified'; end if;
 if trim(coalesce(link_, '')) !~ '^https://[^\s<>"]{4,}$' then raise exception 'The link must start with https://'; end if; if length(link_) > 300 then raise exception 'That link is too long'; end if; if length(trim(coalesce(known, ''))) not between 2 and 80 then raise exception 'Add the name you make music under'; end if; if length(trim(coalesce(why_, ''))) < 10 then raise exception 'Tell us a bit more about you'; end if;
 select * into v from verify_asks where member = me; if v.status = 'waiting' then raise exception 'We’re already looking at it'; end if; if v.status = 'no' and v.decided_at > now() - interval '30 days' then raise exception 'You can ask again 30 days after the last answer'; end if;
 insert into verify_asks (member, known_as, why, link) values (me, trim(known), left(trim(why_), 600), trim(link_)) on conflict (member) do update set known_as = excluded.known_as, why = excluded.why, link = excluded.link, status = 'waiting', note = '', decided_by = null, decided_at = null, created_at = now(); end $$;
create function public.verify_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$ begin if not is_admin() then raise exception 'Admins only'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id', v.member, 'name', p.name, 'avatar', p.avatar, 'known_as', v.known_as, 'why', v.why, 'link', v.link, 'at', v.created_at, 'joined', p.created_at, 'followers', (select count(*) from follows where followed = p.id)) order by v.created_at) from verify_asks v join profiles p on p.id = v.member where v.status = 'waiting'), '[]'); end $$;
create function public.verify_decide(who uuid, yes boolean, note_ text default '') returns void language plpgsql security definer set search_path to 'public' as $$ begin if not is_admin() then raise exception 'Admins only'; end if; if who = auth.uid() and (select role from profiles where id = who) <> 'founder' then raise exception 'Someone else has to decide yours'; end if;
 update verify_asks set status = case when yes then 'yes' else 'no' end, note = left(trim(coalesce(note_, '')), 200), decided_by = auth.uid(), decided_at = now() where member = who and status = 'waiting'; if not found then raise exception 'That’s already been answered'; end if;
 if yes then update profiles set badges = array_append(badges, 'verified') where id = who and not 'verified' = any (badges); end if;
 insert into notifications (recipient, kind, body, link) values (who, 'news', case when yes then 'You’re verified! Your tick is on your profile now.' else left('We couldn’t verify you this time.' || case when trim(coalesce(note_, '')) <> '' then ' ' || trim(note_) else '' end || ' You can ask again in 30 days.', 400) end, '/profile'); end $$;

-- 7. Followers hear about a new song, at most once every 6 hours for each artist.
create function public.song_tell() returns trigger language plpgsql security definer set search_path to 'public' as $$ begin begin
 if new.audio <> '' and not new.plus_only and not new.removed and not exists (select 1 from posts where author = new.author and audio <> '' and not plus_only and id <> new.id and created_at > now() - interval '6 hours') then
  insert into notifications (recipient, actor, kind, body, link) select f.follower, new.author, 'news', 'shared a new song', '/community?post=' || new.id from follows f where f.followed = new.author and not exists (select 1 from blocks b where (b.blocker = f.follower and b.blocked = new.author) or (b.blocker = new.author and b.blocked = f.follower)) limit 2000; end if;
 exception when others then raise warning 'song_tell: %', sqlerrm; end; return new; end $$;
create trigger song_tell after insert on public.posts for each row execute function public.song_tell();

-- 8. This week: your own numbers and the best of Musi. Nothing is made up, so a quiet week is a short page.
create function public.my_week() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$ declare me uuid := auth.uid(); a timestamptz := now() - interval '7 days'; begin if not active() then raise exception 'Sign in first'; end if;
 return jsonb_build_object('me', jsonb_build_object('followers', (select count(*) from follows where followed = me and created_at > a), 'likes', (select count(*) from likes k join posts p on p.id = k.post where p.author = me and k.author <> me and k.created_at > a), 'comments', (select count(*) from comments c join posts p on p.id = c.post where p.author = me and c.author <> me and c.created_at > a), 'plays', (select count(*) from artist_events where owner = me and kind = 'play' and at > a)),
  'songs', coalesce((select jsonb_agg(song_card(q.id) order by q.pts desc, q.created_at desc) from (select s.id, s.created_at, (select count(*) from likes where post = s.id and author <> s.author and created_at > a) + (select count(*) from artist_events where kind = 'play' and ref = s.id and at > a) pts from songs_open() s where s.created_at > now() - interval '30 days' order by pts desc, s.created_at desc limit 6) q), '[]'),
  'artists', coalesce((select jsonb_agg(artist_card(q.id) || jsonb_build_object('why', q.why) order by q.pts desc) from (select p.id, 3 * (select count(*) from follows where followed = p.id and created_at > a) + 2 * (case when p.genres && m.genres then 2 else 0 end) + (case when town_key(p.location) <> '' and town_key(p.location) = town_key(m.location) then 3 else 0 end) + (select count(*) from follows x join follows y on y.follower = x.followed where x.follower = me and y.followed = p.id) pts,
    case when exists (select 1 from follows x join follows y on y.follower = x.followed where x.follower = me and y.followed = p.id) then 'Followed by people you follow' when p.genres && m.genres then 'Shares your taste in music' when town_key(p.location) <> '' and town_key(p.location) = town_key(m.location) then 'From your town' else 'Makes music on Musi' end why
    from profiles p cross join (select genres, location from profiles where id = me) m where p.id <> me and not p.official and fine(p.id) and not exists (select 1 from follows where follower = me and followed = p.id) and exists (select 1 from songs_open() s where s.author = p.id) order by pts desc limit 8) q), '[]'),
  'gigs', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'venue', g.venue, 'town', g.town, 'starts_at', g.starts_at) order by g.starts_at) from (select * from gigs where status = 'approved' and starts_at between now() and now() + interval '7 days' order by starts_at limit 6) g), '[]')); end $$;

-- Every morning: a reminder for today's gigs and group events. Friday evening: the round-up, only for people with something to see.
create function public.day_tick() returns void language plpgsql security definer set search_path to 'public' as $$ begin
 with due as (update gig_going w set told = true from gigs g where g.id = w.gig and not w.told and g.status = 'approved' and (g.starts_at at time zone 'Europe/London')::date = (now() at time zone 'Europe/London')::date and g.starts_at > now() returning w.member, g.id, g.title, g.venue) insert into notifications (recipient, kind, body, link) select member, 'news', left('Today: ' || title || ' at ' || venue || '. Have a great time!', 400), '/gigs?id=' || id from due;
 insert into notifications (recipient, kind, body, grp) select w.member, 'group', left('Today in ' || g.name || ': ' || e.title, 400), g.id from group_events e join groups g on g.id = e.grp join group_event_going w on w.event = e.id join group_members m on m.grp = g.id and m.member = w.member and not m.banned where (e.starts_at at time zone 'Europe/London')::date = (now() at time zone 'Europe/London')::date and e.starts_at > now(); end $$;
create function public.week_tick() returns void language sql security definer set search_path to 'public' as $$
 insert into notifications (recipient, kind, body, link) select p.id, 'news', 'Your week on Musi is ready', '/discover?tab=week' from profiles p where not p.official and (p.banned_until is null or p.banned_until < now()) and p.created_at < now() - interval '3 days' and not exists (select 1 from notifications n where n.recipient = p.id and n.link = '/discover?tab=week' and n.created_at > now() - interval '5 days')
  and (exists (select 1 from follows where followed = p.id and created_at > now() - interval '7 days') or exists (select 1 from likes k join posts o on o.id = k.post where o.author = p.id and k.author <> p.id and k.created_at > now() - interval '7 days') or exists (select 1 from follows f join posts o on o.author = f.followed where f.follower = p.id and o.created_at > now() - interval '7 days' and not o.removed)) $$;

-- 9. Real numbers for admins.
create function public.musi_stats() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$ declare a timestamptz := now() - interval '7 days'; z timestamptz := now() - interval '14 days'; begin if not is_admin() then raise exception 'Admins only'; end if;
 return jsonb_build_object('members', (select count(*) from profiles where not official), 'joined', (select count(*) from profiles where not official and created_at > a), 'joined_before', (select count(*) from profiles where not official and created_at > z and created_at <= a),
  'active', (select count(distinct user_id) from auth.sessions where coalesce(refreshed_at at time zone 'UTC', updated_at, created_at) > a), 'posts', (select count(*) from posts where not removed and created_at > a), 'posts_before', (select count(*) from posts where not removed and created_at > z and created_at <= a), 'songs', (select count(*) from posts where not removed and audio <> ''), 'plays', (select count(*) from artist_events where kind = 'play' and at > a),
  'comments', (select count(*) from comments where created_at > a), 'likes', (select count(*) from likes where created_at > a), 'groups', (select count(*) from groups where kind <> 'staff'), 'gigs', (select count(*) from gigs where status = 'approved' and starts_at > now()),
  'plans', coalesce((select jsonb_object_agg(tier, n) from (select tier, count(distinct member) n from entitlements where ended_at is null and (until is null or until > now()) group by tier) q), '{}'), 'paying', (select count(*) from subscriptions where status in ('active', 'trialing', 'past_due')),
  'days', (select jsonb_agg(jsonb_build_object('day', d::date, 'joined', (select count(*) from profiles where not official and (created_at at time zone 'Europe/London')::date = d::date), 'posts', (select count(*) from posts where not removed and (created_at at time zone 'Europe/London')::date = d::date)) order by d) from generate_series((now() at time zone 'Europe/London')::date - 13, (now() at time zone 'Europe/London')::date, interval '1 day') d)); end $$;

-- Nothing here can be reached except through the functions above.
alter table public.group_events enable row level security; alter table public.group_event_going enable row level security; alter table public.gig_going enable row level security; alter table public.verify_asks enable row level security;
revoke all on public.group_events, public.group_event_going, public.gig_going, public.verify_asks from anon, authenticated;
do $$ declare f record; begin for f in select oid::regprocedure s, proname n from pg_proc where pronamespace = 'public'::regnamespace and proname in ('pace','feed_for_you','group_tell','group_board','group_notice','group_event_add','group_event_go','group_event_drop','group_feature','group_unfeature','group_picks','gig_go','gig_crowd','verify_mine','verify_ask','verify_list','verify_decide','song_tell','my_week','day_tick','week_tick','musi_stats') loop
 execute format('revoke all on function %s from public, anon, authenticated', f.s); if f.n not in ('pace','group_tell','group_unfeature','song_tell','day_tick','week_tick') then execute format('grant execute on function %s to authenticated', f.s); end if; end loop; end $$;
select cron.schedule('musi-day', '30 8 * * *', 'select public.day_tick()'); select cron.schedule('musi-week', '0 17 * * 5', 'select public.week_tick()');
