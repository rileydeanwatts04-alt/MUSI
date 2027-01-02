-- The real-places map. Squares of OpenStreetMap places are kept for a while; people can save places.
create table public.place_tiles (id text primary key check (id ~ '^(music|food)/\d{1,5}/\d{1,5}$'), at timestamptz not null default now(), list jsonb not null check (jsonb_typeof(list) = 'array'));
create index place_tiles_at on public.place_tiles (at);
create table public.place_asks (member uuid not null references public.profiles(id) on delete cascade, hour timestamptz not null, n integer not null default 0, primary key (member, hour));
create table public.saved_places (member uuid not null default auth.uid() references public.profiles(id) on delete cascade, place text not null check (place ~ '^[nwr]\d{1,14}$'), name text not null check (length(name) between 1 and 100), kind text not null check (kind ~ '^[a-z]{2,12}$'), label text not null default '' check (length(label) <= 60), lat double precision not null check (lat between -90 and 90), lng double precision not null check (lng between -180 and 180), at timestamptz not null default now(), primary key (member, place));
alter table public.place_tiles enable row level security; alter table public.place_asks enable row level security; alter table public.saved_places enable row level security;
revoke all on public.place_tiles, public.place_asks from public, anon, authenticated; revoke all on public.saved_places from public, anon; revoke all on public.saved_places from authenticated; grant select, delete on public.saved_places to authenticated; grant insert (place, name, kind, label, lat, lng) on public.saved_places to authenticated;
grant all on public.place_tiles, public.place_asks to service_role;
-- Your saved places are only ever yours to see.
create policy "own saved places" on public.saved_places for select to authenticated using (member = (select auth.uid()));
create policy "save places" on public.saved_places for insert to authenticated with check (member = (select auth.uid()) and active());
create policy "forget places" on public.saved_places for delete to authenticated using (member = (select auth.uid()));
create function public.saved_places_cap() returns trigger language plpgsql security definer set search_path = public as $$ begin perform pg_advisory_xact_lock(hashtext('saved' || new.member::text)); if (select count(*) from saved_places where member = new.member) >= 500 then raise exception 'You can save up to 500 places.'; end if; return new; end $$;
create trigger saved_places_cap before insert on public.saved_places for each row execute function saved_places_cap(); revoke all on function public.saved_places_cap() from public, anon, authenticated;
-- How many new squares may be fetched right now: 240 an hour for one person, 90 a minute for all of Musi, so the free helpers are never flooded.
create function public.place_ask(who uuid, n integer) returns integer language plpgsql security definer set search_path = public as $$
declare h timestamptz := date_trunc('hour', now()); used integer; busy integer; ok integer;
begin
 if n is null or n < 1 then return 0; end if; if exists (select 1 from profiles where id = who and banned_until > now()) or not exists (select 1 from profiles where id = who) then return 0; end if;
 perform pg_advisory_xact_lock(hashtext('place_ask')); delete from place_asks where hour < now() - interval '1 day'; select coalesce((select a.n from place_asks a where a.member = who and a.hour = h), 0) into used; select count(*) into busy from place_tiles where at > now() - interval '1 minute';
 ok := greatest(0, least(n, 240 - used, 90 - busy)); if ok > 0 then insert into place_asks as a values (who, h, ok) on conflict (member, hour) do update set n = a.n + excluded.n; end if; return ok;
end $$;
revoke all on function public.place_ask(uuid, integer) from public, anon, authenticated; grant execute on function public.place_ask(uuid, integer) to service_role;
-- Squares nobody has looked at being refreshed for two months are dropped.
select cron.schedule('musi-places', '20 4 * * *', $$delete from public.place_tiles where at < now() - interval '60 days'$$);
