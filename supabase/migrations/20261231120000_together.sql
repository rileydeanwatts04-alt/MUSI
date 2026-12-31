-- 1. Colours and speed for the spinning photo frame (musi+ Artist).
alter table public.profile_styles add column ring text[] not null default '{}', add column speed smallint not null default 2;
do $do$ declare s text := pg_get_functiondef('public.save_style(jsonb)'::regprocedure); x text := pg_get_functiondef('public.profile_extras(uuid)'::regprocedure); n int;
 a text[] := array[
  $a$'releases','wins','links') then raise exception 'Unknown setting'$a$, $a$'releases','wins','links','ring','speed') then raise exception 'Unknown setting'$a$,
  $a$'headline','releases','wins','links') and t <> 'artist'$a$, $a$'headline','releases','wins','links','ring','speed') and t <> 'artist'$a$,
  $a$ o.releases := coalesce(j->'releases', o.releases);$a$, $a$ if j ? 'ring' then o.ring := array(select jsonb_array_elements_text(j->'ring')); end if; if j ? 'speed' then if coalesce(j->>'speed','') !~ '^[1-3]$' then raise exception 'Unknown style'; end if; o.speed := (j->>'speed')::smallint; end if;
 if cardinality(o.ring) not in (0,2,3,4) or exists (select 1 from unnest(o.ring) c where c is null or c !~ '^#[0-9a-f]{6}$') then raise exception 'Pick two to four colours for your frame'; end if;
 o.releases := coalesce(j->'releases', o.releases);$a$,
  'jsonb_array_length(o.links) > 6', 'jsonb_array_length(o.links) > 18',
  'links=o.links, updated_at', 'links=o.links, ring=o.ring, speed=o.speed, updated_at'];
begin
 for n in 1..array_length(a,1)/2 loop if position(a[n*2-1] in s) = 0 then raise exception 'save_style changed: %', a[n*2-1]; end if; s := replace(s, a[n*2-1], a[n*2]); end loop; execute s;
 if position($a$'frame', frame)$a$ in x) = 0 then raise exception 'profile_extras changed'; end if; execute replace(x, $a$'frame', frame)$a$, $a$'frame', frame, 'ring', ring, 'speed', speed)$a$); end $do$;
-- Lets feeds show the frame around small photos. Empty unless they are musi+ Artist and use it.
create function public.halo(p profiles) returns text language sql stable security definer set search_path = public as $$ select coalesce((select array_to_string(ring, ',') || '|' || speed from profile_styles where member = p.id and frame = 'spin' and tier_of(p.id) = 'artist' and not blocked_with(p.id)), '') $$;
revoke all on function public.halo(profiles) from public, anon; grant execute on function public.halo(profiles) to authenticated;

-- 2. Tagging people in posts, and posting together. Posting together only counts once the other person says yes.
create table public.post_people (
  post uuid not null references public.posts(id) on delete cascade,
  person uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('tag','together')),
  ok boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (post, person)
);
create index post_people_person on public.post_people (person, kind) where ok;
alter table public.post_people enable row level security;
revoke all on public.post_people from anon, authenticated; grant select, delete on public.post_people to authenticated;
create function public.owns_post(p uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from posts where id = p and author = auth.uid()) $$;
create policy see on public.post_people for select to authenticated using ((ok or person = (select auth.uid()) or owns_post(post)) and not blocked_with(person) and exists (select 1 from public.posts x where x.id = post));
create policy untag on public.post_people for delete to authenticated using (person = (select auth.uid()) or owns_post(post));

create function public.add_people(p uuid, tags uuid[], together uuid[]) returns void language plpgsql security definer set search_path = public as $$ declare x posts; w uuid; n text; begin
 select * into x from posts where id = p for update; if x.id is null or x.author <> auth.uid() or not active() then raise exception 'You can only add people to your own posts'; end if;
 tags := array(select distinct t from unnest(coalesce(tags,'{}')) t where t is not null and t <> x.author and not t = any (coalesce(together,'{}'))); together := array(select distinct t from unnest(coalesce(together,'{}')) t where t is not null and t <> x.author);
 if cardinality(tags) + (select count(*) from post_people where post = p and kind = 'tag') > 10 then raise exception 'You can tag up to 10 people'; end if;
 if cardinality(together) + (select count(*) from post_people where post = p and kind = 'together') > 3 then raise exception 'You can post together with up to 3 people'; end if;
 if (select count(*) from post_people q join posts y on y.id = q.post where y.author = x.author and q.created_at > now() - interval '1 hour') + cardinality(tags) + cardinality(together) > 60 then raise exception 'That’s a lot of tags. Try again later'; end if;
 foreach w in array tags || together loop
  select name into n from profiles where id = w and (banned_until is null or banned_until < now()); if n is null or blocked_with(w) then raise exception 'One of those people can’t be added'; end if;
  if x.plus_only and tier_of(w) = '' then raise exception '% isn’t a musi+ member, so they couldn’t see this post', n; end if; end loop;
 insert into post_people (post, person, kind, ok) select p, t, 'tag', true from unnest(tags) t on conflict do nothing;
 insert into post_people (post, person, kind, ok) select p, t, 'together', false from unnest(together) t on conflict (post, person) do update set kind = 'together', ok = false where post_people.kind = 'tag';
 insert into notifications (recipient, actor, kind, post, body) select q.person, x.author, 'tag', p, case q.kind when 'tag' then 'tagged you in a post' else 'wants to share a post with you. Open it to say yes or no' end from post_people q where q.post = p and q.person = any (tags || together); end $$;

create function public.answer_together(p uuid, yes boolean) returns void language plpgsql security definer set search_path = public as $$ declare a uuid; begin
 if not active() then raise exception 'Your account can’t do this right now'; end if;
 if yes then update post_people set ok = true where post = p and person = auth.uid() and kind = 'together' and not ok; else delete from post_people where post = p and person = auth.uid(); end if;
 if not found then return; end if; select author into a from posts where id = p;
 if yes then insert into notifications (recipient, actor, kind, post, body) values (a, auth.uid(), 'tag', p, 'said yes. The post is on both your profiles now'); end if; end $$;

create function public.find_people(q text) returns table(id uuid, name text, avatar text) language sql stable security definer set search_path = public as $$
 select p.id, p.name, p.avatar from profiles p where active() and p.id <> auth.uid() and length(trim(q)) > 0 and (p.banned_until is null or p.banned_until < now()) and not blocked_with(p.id) and position(lower(trim(q)) in lower(p.name)) > 0
 order by position(lower(trim(q)) in lower(p.name)), exists (select 1 from follows where follower = auth.uid() and followed = p.id) desc, p.name limit 8 $$;
revoke all on function public.owns_post(uuid), public.add_people(uuid,uuid[],uuid[]), public.answer_together(uuid,boolean), public.find_people(text) from public, anon;
grant execute on function public.owns_post(uuid), public.add_people(uuid,uuid[],uuid[]), public.answer_together(uuid,boolean), public.find_people(text) to authenticated;
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('like','comment','follow','gig','idea','collab','live','mod','group','plus','tag'));
