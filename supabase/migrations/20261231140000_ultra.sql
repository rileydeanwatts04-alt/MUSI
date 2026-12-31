-- musi ULTRA. Everywhere else it counts as musi+ Artist, so nothing that exists has to change; is_ultra() opens the extra tools.
alter table public.tiers drop constraint tiers_id_check; alter table public.tiers add constraint tiers_id_check check (id in ('plus','artist','ultra'));
insert into public.tiers (id, name, tagline, benefits, price, selling) values ('ultra','musi ULTRA','Your whole music career in one place.', array['Everything in musi+ Artist','Your own label dashboard for singles, EPs and albums','One calendar for releases, gigs, tasks and campaigns','AI Manager that knows your releases, gigs and stats','Creative studio for captions, bios, press releases and ideas','Track what you earn and spend','Contacts for venues, press and collaborators','A press kit you can save as a PDF'], 1499, false);
create or replace function public.tier_of(who uuid) returns text language sql stable security definer set search_path = public as $$
 select case when exists (select 1 from profiles where id = who and role in ('admin','founder')) then 'artist'
  else coalesce((select case tier when 'ultra' then 'artist' else tier end from entitlements where member = who and ended_at is null and (until is null or until > now()) order by (tier in ('artist','ultra')) desc limit 1), '') end $$;
create function public.is_ultra(who uuid) returns boolean language sql stable security definer set search_path = public as $$
 select exists (select 1 from profiles where id = who and role in ('admin','founder')) or exists (select 1 from entitlements where member = who and tier = 'ultra' and ended_at is null and (until is null or until > now())) $$;
revoke all on function public.is_ultra(uuid) from public, anon; grant execute on function public.is_ultra(uuid) to authenticated, service_role;
do $do$ declare s text; f text; a text; b text; begin
 foreach f in array array['my_premium()','gift_premium(uuid,text,integer,text)','premium_admin()'] loop
  s := pg_get_functiondef(('public.' || f)::regprocedure);
  a := case f when 'my_premium()' then $a$return jsonb_build_object('tier', t, $a$ when 'premium_admin()' then $a$'monthly', (select$a$ else $a$level not in ('plus','artist')$a$ end;
  b := case f when 'my_premium()' then $a$return jsonb_build_object('tier', t, 'ultra', is_ultra(me), $a$ when 'premium_admin()' then $a$'ultra', (select count(*) from subscriptions where live and tier = 'ultra' and status in ('active','trialing')), 'monthly', (select$a$ else $a$level not in ('plus','artist','ultra')$a$ end;
  if position(a in s) = 0 then raise exception '% changed', f; end if; execute replace(s, a, b); end loop; end $do$;

-- Everything an artist keeps in their label. Private to them: not even admins can read it.
create table public.ultra_records (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('release','task','campaign','milestone','contact','money','note','kit')),
  title text not null check (length(trim(title)) between 1 and 120),
  tag text not null default '' check (length(tag) <= 40),
  day date, until date, done boolean not null default false,
  pence integer not null default 0 check (pence between -100000000 and 100000000),
  parent uuid references public.ultra_records(id) on delete set null,
  body text not null default '' check (length(body) <= 8000),
  picture text not null default '' check (length(picture) < 400000 and (picture = '' or picture like 'data:image/jpeg;%')),
  more jsonb not null default '{}' check (jsonb_typeof(more) = 'object' and pg_column_size(more) < 6000),
  created_at timestamptz not null default now()
);
create index ultra_records_owner on public.ultra_records (owner, kind, day);
create index ultra_records_parent on public.ultra_records (parent);
create unique index ultra_records_kit on public.ultra_records (owner) where kind = 'kit';
alter table public.ultra_records enable row level security; revoke all on public.ultra_records from anon, authenticated;
grant select, delete on public.ultra_records to authenticated;
grant insert (kind, title, tag, day, until, done, pence, parent, body, picture, more), update (title, tag, day, until, done, pence, parent, body, picture, more) on public.ultra_records to authenticated;
create function public.ultra_room() returns boolean language sql stable security definer set search_path = public as $$ select count(*) < 2000 from ultra_records where owner = auth.uid() $$;
create function public.ultra_mine(p uuid) returns boolean language sql stable security definer set search_path = public as $$ select p is null or exists (select 1 from ultra_records where id = p and owner = auth.uid()) $$;
revoke all on function public.ultra_room(), public.ultra_mine(uuid) from public, anon; grant execute on function public.ultra_room(), public.ultra_mine(uuid) to authenticated;
-- People can always read and delete what they made. Adding and changing needs ULTRA.
create policy see on public.ultra_records for select to authenticated using (owner = (select auth.uid()));
create policy remove on public.ultra_records for delete to authenticated using (owner = (select auth.uid()));
create policy add on public.ultra_records for insert to authenticated with check (owner = (select auth.uid()) and (select is_ultra(auth.uid())) and (select active()) and ultra_room() and ultra_mine(parent));
create policy change on public.ultra_records for update to authenticated using (owner = (select auth.uid()) and (select is_ultra(auth.uid())) and (select active())) with check (owner = (select auth.uid()) and ultra_mine(parent));

-- AI: 300 asks a month each, counted on the server. The founder's key is locked in the vault.
create table public.ultra_ai_use (member uuid not null references public.profiles(id) on delete cascade, month date not null, used integer not null default 0, primary key (member, month));
alter table public.ultra_ai_use enable row level security; revoke all on public.ultra_ai_use from anon, authenticated;
create function public.ultra_spend(who uuid, back boolean default false) returns integer language plpgsql security definer set search_path = public as $$ declare m date := date_trunc('month', now())::date; n int; begin
 if back then update ultra_ai_use set used = greatest(0, used - 1) where member = who and month = m; return 0; end if;
 if not is_ultra(who) then return -2; end if;
 insert into ultra_ai_use values (who, m, 1) on conflict (member, month) do update set used = ultra_ai_use.used + 1 where ultra_ai_use.used < 300 returning used into n;
 return case when n is null then -1 else 300 - n end; end $$;
create function public.ai_key(fresh text default null) returns text language plpgsql security definer set search_path = '' as $$ declare i uuid; begin
 if fresh is not null then select id into i from vault.secrets where name = 'musi_ai_key'; if i is null then perform vault.create_secret(fresh, 'musi_ai_key'); else perform vault.update_secret(i, fresh); end if; return null; end if;
 return (select decrypted_secret from vault.decrypted_secrets where name = 'musi_ai_key'); end $$;
revoke all on function public.ultra_spend(uuid,boolean), public.ai_key(text) from public, anon, authenticated; grant execute on function public.ultra_spend(uuid,boolean), public.ai_key(text) to service_role; grant select on public.ultra_records, public.ultra_ai_use to service_role;
