-- People who asked for one email when Musi is out. Only the server can read this.
create extension if not exists pg_cron; create extension if not exists pg_net;
create table public.launch_reminders (email text primary key check (email = lower(email) and length(email) <= 200 and email ~ '^[^[:space:]@,;<>"]+@[^[:space:]@,;<>"]+\.[^[:space:]@,;<>"]+$'), created_at timestamptz not null default now(), claimed_at timestamptz, tries smallint not null default 0);
alter table public.launch_reminders enable row level security; revoke all on public.launch_reminders from anon, authenticated; grant select, insert, update, delete on public.launch_reminders to service_role;
create table public.launch_sent (day date primary key, n integer not null default 0); alter table public.launch_sent enable row level security; revoke all on public.launch_sent from anon, authenticated; grant select on public.launch_sent to service_role;
create function public.launch_join(mail text) returns text language plpgsql security definer set search_path = public as $$ declare m text := lower(trim(mail)); begin
 if now() >= '2027-01-15 00:00+00' then return 'open'; end if;
 if exists (select 1 from launch_reminders where email = m) then return 'ok'; end if;
 if (select count(*) from launch_reminders where created_at > now() - interval '1 hour') >= 500 or (select count(*) from launch_reminders) >= 20000 then return 'busy'; end if;
 begin insert into launch_reminders (email) values (m) on conflict do nothing; exception when check_violation or not_null_violation then return 'bad'; end; return 'ok'; end $$;
create function public.launch_take() returns setof text language plpgsql security definer set search_path = public as $$ declare room integer; begin
 if now() < '2027-01-15 09:00+00' then return; end if; perform pg_advisory_xact_lock(7151);
 room := least(25, 350 - coalesce((select n from launch_sent where day = current_date), 0)); if room <= 0 then return; end if;
 return query update launch_reminders set claimed_at = now(), tries = tries + 1 where email in (select email from launch_reminders where tries < 3 and (claimed_at is null or claimed_at < now() - interval '30 minutes') order by created_at limit room for update skip locked) returning email; end $$;
create function public.launch_done(mail text) returns void language plpgsql security definer set search_path = public as $$ begin delete from launch_reminders where email = mail; if found then insert into launch_sent values (current_date, 1) on conflict (day) do update set n = launch_sent.n + 1; end if; end $$;
revoke all on function public.launch_join(text), public.launch_take(), public.launch_done(text) from public, anon, authenticated; grant execute on function public.launch_join(text), public.launch_take(), public.launch_done(text) to service_role;
select cron.schedule('musi-launch-emails', '*/10 9-20 15-20 1 *', $$select net.http_post(url := 'https://hhhbawzndqnnigjtlooa.supabase.co/functions/v1/launch', body := '{}'::jsonb, timeout_milliseconds := 120000)$$);
