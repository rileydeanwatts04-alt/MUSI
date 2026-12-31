-- Private messages between two members. Only those two can read them. Admins only ever see a copy of a message someone reports.
create table public.dm_settings (member uuid primary key references public.profiles(id) on delete cascade, who text not null default 'everyone' check (who in ('everyone','following','nobody')));
create table public.dm_threads (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles(id) on delete cascade,
  b uuid not null references public.profiles(id) on delete cascade,
  starter uuid not null,
  status text not null default 'asked' check (status in ('asked','open','no')),
  read_a timestamptz not null default now(), read_b timestamptz not null default now(),
  last_at timestamptz not null default now(), created_at timestamptz not null default now(),
  check (a < b), unique (a, b)
);
create index dm_threads_b on public.dm_threads (b);
create table public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  thread uuid not null references public.dm_threads(id) on delete cascade,
  author uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index dm_messages_thread on public.dm_messages (thread, created_at desc);
create index dm_messages_author on public.dm_messages (author, created_at desc);
alter table public.dm_settings enable row level security; alter table public.dm_threads enable row level security; alter table public.dm_messages enable row level security;
revoke all on public.dm_settings, public.dm_threads, public.dm_messages from anon, authenticated;
grant select, delete on public.dm_messages to authenticated; grant select on public.dm_settings to authenticated;
create function public.in_dm(t uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from dm_threads where id = t and auth.uid() in (a, b) and not blocked_with(case when a = auth.uid() then b else a end) and not (status = 'no' and starter <> auth.uid())) $$;
create policy see on public.dm_messages for select to authenticated using (in_dm(thread));
create policy unsay on public.dm_messages for delete to authenticated using (author = (select auth.uid()));
create policy mine on public.dm_settings for select to authenticated using (member = (select auth.uid()));
create trigger keep_kind before insert on public.dm_messages for each row execute function keep_kind('body');
create trigger sticker_check before insert on public.dm_messages for each row execute function sticker_check();

-- The first message to someone who doesn't follow you is a request: up to 3 messages until they say yes or reply.
create function public.dm_send(who uuid, words text) returns uuid language plpgsql security definer set search_path = public as $$ declare me uuid := auth.uid(); p profiles; t dm_threads; rule text; follows_me boolean; begin
 if not active() then raise exception 'Your account can’t do this right now'; end if;
 select * into p from profiles where id = who; if p.id is null or who = me or blocked_with(who) or p.banned_until > now() then raise exception 'You can’t message this account'; end if;
 if p.official then raise exception 'Use Support to reach the Musi team'; end if;
 if (select count(*) from dm_messages where author = me and created_at > now() - interval '10 seconds') >= 6 then raise exception 'You’re sending messages too fast'; end if;
 select * into t from dm_threads where a = least(me, who) and b = greatest(me, who) for update;
 if t.id is null then
  follows_me := exists (select 1 from follows where follower = who and followed = me); select coalesce((select s.who from dm_settings s where s.member = p.id), 'everyone') into rule;
  if rule = 'nobody' or (rule = 'following' and not follows_me) then raise exception '% isn’t taking new messages', p.name; end if;
  if (select count(*) from dm_threads where starter = me and created_at > now() - interval '1 day') >= 15 then raise exception 'You’ve messaged a lot of new people today. Try again tomorrow'; end if;
  insert into dm_threads (a, b, starter, status) values (least(me, who), greatest(me, who), me, case when follows_me then 'open' else 'asked' end) on conflict do nothing;
  select * into t from dm_threads where a = least(me, who) and b = greatest(me, who) for update;
 end if;
 if t.starter = me and t.status = 'no' then raise exception '% isn’t taking messages from you', p.name; end if;
 if t.starter = me and t.status = 'asked' and (select count(*) from dm_messages where thread = t.id and author = me) >= 3 then raise exception 'Wait for % to accept before you send more', p.name; end if;
 insert into dm_messages (thread, author, body) values (t.id, me, trim(words));
 update dm_threads set last_at = now(), status = case when t.starter <> me then 'open' else status end, read_a = case when a = me then now() else read_a end, read_b = case when b = me then now() else read_b end where id = t.id; return t.id; end $$;
create function public.dm_answer(t uuid, yes boolean) returns void language plpgsql security definer set search_path = public as $$ begin
 if not active() then raise exception 'Your account can’t do this right now'; end if;
 update dm_threads set status = case when yes then 'open' else 'no' end where id = t and auth.uid() in (a, b) and starter <> auth.uid() and status = 'asked'; end $$;
create function public.dm_read(t uuid) returns void language sql security definer set search_path = public as $$ update dm_threads set read_a = case when a = auth.uid() then now() else read_a end, read_b = case when b = auth.uid() then now() else read_b end where id = t and auth.uid() in (a, b) $$;
create function public.dm_who(rule text) returns void language plpgsql security definer set search_path = public as $$ begin if not active() then raise exception 'Your account can’t do this right now'; end if; insert into dm_settings (member, who) values (auth.uid(), rule) on conflict (member) do update set who = excluded.who; end $$;
create function public.my_dms() returns table(id uuid, person uuid, name text, avatar text, role text, badges text[], plus text, status text, mine boolean, last text, last_mine boolean, last_at timestamptz, unread bigint) language sql stable security definer set search_path = public as $$
 select t.id, p.id, p.name, p.avatar, p.role, p.badges, tier_of(p.id), case when t.starter = auth.uid() and t.status = 'no' then 'asked' else t.status end, t.starter = auth.uid(), coalesce(m.body, ''), coalesce(m.author = auth.uid(), false), t.last_at,
  (select count(*) from (select 1 from dm_messages z where z.thread = t.id and z.author <> auth.uid() and z.created_at > case when t.a = auth.uid() then t.read_a else t.read_b end limit 100) q)
 from dm_threads t join profiles p on p.id = case when t.a = auth.uid() then t.b else t.a end left join lateral (select body, author from dm_messages where thread = t.id order by created_at desc limit 1) m on true
 where auth.uid() in (t.a, t.b) and not blocked_with(p.id) and not (t.status = 'no' and t.starter <> auth.uid()) and m.body is not null order by t.last_at desc limit 200 $$;
create function public.dm_unread() returns bigint language sql stable security definer set search_path = public as $$ select count(*) from my_dms() where unread > 0 $$;
revoke all on function public.in_dm(uuid), public.dm_send(uuid,text), public.dm_answer(uuid,boolean), public.dm_read(uuid), public.dm_who(text), public.my_dms(), public.dm_unread() from public, anon;
grant execute on function public.in_dm(uuid), public.dm_send(uuid,text), public.dm_answer(uuid,boolean), public.dm_read(uuid), public.dm_who(text), public.my_dms(), public.dm_unread() to authenticated;

-- Reporting a private message sends admins a copy of that one message.
alter table public.flags drop constraint flags_kind_check; alter table public.flags add constraint flags_kind_check check (kind in ('person','message','group','comment','live','blind','dm'));
do $do$ declare s text := pg_get_functiondef('public.flag(text,uuid,text)'::regprocedure); x text := pg_get_functiondef('public.flag_remove(uuid)'::regprocedure); a text := $a$elsif what = 'group' then$a$; b text := $b$elsif x.kind = 'comment' then$b$; begin
 if position(a in s) = 0 or position(b in x) = 0 then raise exception 'flag changed'; end if;
 execute replace(s, a, $a$elsif what = 'dm' then select author, body into t, w from dm_messages where id = id_ and in_dm(thread) and author <> auth.uid(); $a$ || a); execute replace(x, b, $b$elsif x.kind = 'dm' then delete from dm_messages where id = x.ref; $b$ || b); end $do$;
