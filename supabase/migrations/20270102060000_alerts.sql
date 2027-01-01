-- Alerts outside the app. One row per alert. Phones are sent it by the push function, and computers pick it up while Musi is running.
create table public.alert_prefs (member uuid primary key references public.profiles(id) on delete cascade, off text[] not null default '{}');
create table public.push_subs (id uuid primary key default gen_random_uuid(), member uuid not null references public.profiles(id) on delete cascade, endpoint text not null unique, p256dh text not null, auth text not null, created_at timestamptz not null default now());
create index push_subs_member on public.push_subs (member);
create table public.alerts (id uuid primary key default gen_random_uuid(), member uuid not null references public.profiles(id) on delete cascade, kind text not null, title text not null, body text not null default '', link text not null default '/notifications', tag text not null, created_at timestamptz not null default now(), sent_at timestamptz);
create index alerts_member on public.alerts (member, created_at desc);
alter table public.alert_prefs enable row level security; alter table public.push_subs enable row level security; alter table public.alerts enable row level security;
revoke all on public.alert_prefs, public.push_subs, public.alerts from anon, authenticated;

-- Makes an alert, unless the person has that kind turned off or has just had the same one.
create function public.alert_make(m uuid, k text, t text, b text, l text, g text, gap interval default '0') returns void language plpgsql security definer set search_path to 'public' as $$ declare i uuid; begin
 if m is null or exists (select 1 from alert_prefs where member = m and k = any (off)) or exists (select 1 from profiles where id = m and banned_until > now()) then return; end if;
 if gap > interval '0' and exists (select 1 from alerts where member = m and tag = g and created_at > now() - gap) then return; end if;
 insert into alerts (member, kind, title, body, link, tag) values (m, k, left(t, 80), left(regexp_replace(coalesce(b, ''), '\s+', ' ', 'g'), 160), case when l ~ '^/[a-z?=&0-9-]{1,120}$' then l else '/notifications' end, left(g, 80)) returning id into i;
 if exists (select 1 from push_subs where member = m) then perform net.http_post(url := 'https://hhhbawzndqnnigjtlooa.supabase.co/functions/v1/push', body := jsonb_build_object('id', i), timeout_milliseconds := 30000); end if; end $$;

-- A problem with an alert must never stop the message, like or call itself.
create function public.alert_note() returns trigger language plpgsql security definer set search_path to 'public' as $$ declare who text; k text; l text; b text; begin
 begin
  select name into who from profiles where id = new.actor;
  k := case when new.kind in ('like', 'comment', 'follow', 'tag') then 'social' when new.kind in ('live', 'news', 'gig', 'collab') then 'events' when new.kind = 'group' then 'groups' when new.kind = 'mod' then 'must' else 'musi' end;
  b := case new.kind when 'like' then 'liked your post' when 'follow' then 'started following you' when 'comment' then 'commented: “' || new.body || '”' else new.body end;
  l := case when new.kind = 'news' then coalesce(nullif(new.link, ''), '/events') when new.post is not null and new.kind in ('tag', 'like', 'comment') then '/community?post=' || new.post when new.kind = 'group' and new.grp is not null then '/groups?id=' || new.grp when new.kind = 'collab' and new.collab is not null then '/collaborate?id=' || new.collab when new.kind = 'live' then '/live' when new.kind = 'follow' and new.actor is not null then '/user?id=' || new.actor when new.kind = 'idea' then '/ideas' when new.kind = 'plus' then '/premium' else '/notifications' end;
  perform alert_make(new.recipient, k, coalesce(who, 'Musi'), b, l, case when new.kind = 'like' then 'like-' || coalesce(new.post::text, '') else new.id::text end, case when new.kind = 'like' then interval '10 minutes' else interval '0' end);
 exception when others then raise warning 'alert: %', sqlerrm; end; return new; end $$;
create trigger alert_note after insert on public.notifications for each row execute function public.alert_note();

-- Private chats never put the words on a lock screen, only who they're from.
create function public.alert_dm() returns trigger language plpgsql security definer set search_path to 'public' as $$ declare t dm_threads; who text; them uuid; begin
 begin
  select * into t from dm_threads where id = new.thread; them := case when t.a = new.author then t.b else t.a end; select name into who from profiles where id = new.author;
  if t.status <> 'no' and not exists (select 1 from blocks where (blocker = them and blocked = new.author) or (blocker = new.author and blocked = them)) then perform alert_make(them, 'chats', who, case when t.status = 'asked' and t.starter = new.author then 'wants to chat with you' else 'sent you a message' end, '/messages', 'dm-' || t.id, interval '20 seconds'); end if;
 exception when others then raise warning 'alert: %', sqlerrm; end; return new; end $$;
create trigger alert_dm after insert on public.dm_messages for each row execute function public.alert_dm();

create function public.alert_call() returns trigger language plpgsql security definer set search_path to 'public' as $$ declare who text; begin
 begin select name into who from profiles where id = new.caller; perform alert_make(new.callee, 'calls', who, case when new.camera then 'is video calling you' else 'is calling you' end, '/messages', 'call-' || new.id);
 exception when others then raise warning 'alert: %', sqlerrm; end; return new; end $$;
create trigger alert_call after insert on public.calls for each row execute function public.alert_call();

-- Group chats: one alert per group every ten minutes, so a busy chat doesn't buzz all day.
create function public.alert_group() returns trigger language plpgsql security definer set search_path to 'public' as $$ declare who text; g text; m uuid; begin
 begin select name into g from groups where id = new.grp; select name into who from profiles where id = new.author;
  for m in select x.member from group_members x where x.grp = new.grp and not x.banned and x.member <> new.author and not exists (select 1 from blocks where (blocker = x.member and blocked = new.author) or (blocker = new.author and blocked = x.member)) limit 500 loop perform alert_make(m, 'groups', g, who || ' sent a message', '/groups?id=' || new.grp, 'grp-' || new.grp, interval '10 minutes'); end loop;
 exception when others then raise warning 'alert: %', sqlerrm; end; return new; end $$;
create trigger alert_group after insert on public.group_messages for each row execute function public.alert_group();

-- What people can do for themselves.
create function public.alert_mine() returns jsonb language sql stable security definer set search_path to 'public' as $$ select jsonb_build_object('off', coalesce((select to_jsonb(off) from alert_prefs where member = auth.uid()), '[]'), 'phones', (select count(*) from push_subs where member = auth.uid())) $$;
create function public.alert_set(off_ text[]) returns void language plpgsql security definer set search_path to 'public' as $$ begin if auth.uid() is null or not exists (select 1 from profiles where id = auth.uid()) then raise exception 'Sign in first'; end if;
 insert into alert_prefs values (auth.uid(), array(select distinct x from unnest(off_) x where x in ('chats', 'calls', 'groups', 'social', 'events', 'musi'))) on conflict (member) do update set off = excluded.off; end $$;
-- Only the real push services are allowed, so this can't be used to make Musi contact other addresses.
create function public.push_save(endpoint_ text, p256dh_ text, auth_ text) returns void language plpgsql security definer set search_path to 'public' as $$ begin if auth.uid() is null or not exists (select 1 from profiles where id = auth.uid()) then raise exception 'Sign in first'; end if;
 if endpoint_ is null or length(endpoint_) > 1000 or endpoint_ !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[^\s@]+$' or coalesce(p256dh_, '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(auth_, '') !~ '^[A-Za-z0-9_-]{16,40}$' then raise exception 'This browser can’t get alerts'; end if;
 insert into push_subs (member, endpoint, p256dh, auth) values (auth.uid(), endpoint_, p256dh_, auth_) on conflict (endpoint) do update set member = excluded.member, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
 delete from push_subs where member = auth.uid() and id not in (select id from push_subs where member = auth.uid() order by created_at desc limit 10); end $$;
create function public.push_drop(endpoint_ text) returns void language sql security definer set search_path to 'public' as $$ delete from push_subs where endpoint = endpoint_ and member = auth.uid() $$;
create function public.alert_test() returns void language plpgsql security definer set search_path to 'public' as $$ begin if auth.uid() is null then raise exception 'Sign in first'; end if; if exists (select 1 from alerts where member = auth.uid() and tag = 'test' and created_at > now() - interval '10 seconds') then raise exception 'Give it a few seconds, then try again'; end if; perform alert_make(auth.uid(), 'must', 'Musi', 'Alerts are working. This is what they look like.', '/notifications', 'test'); end $$;
-- Computers ask for anything new while Musi is running.
create function public.alert_new(after_ timestamptz default null) returns jsonb language sql stable security definer set search_path to 'public' as $$ select jsonb_build_object('now', clock_timestamp(), 'list', case when after_ is null then '[]'::jsonb else coalesce((select jsonb_agg(x order by x.created_at) from (select id, kind, title, body, link, tag, created_at from alerts where member = auth.uid() and created_at > greatest(after_, now() - interval '5 minutes') order by created_at desc limit 4) x), '[]') end) $$;

-- Only the push function can use these.
create function public.push_take(i uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $$ declare a alerts; begin update alerts set sent_at = now() where id = i and sent_at is null and created_at > now() - interval '10 minutes' returning * into a; if a.id is null then return null; end if;
 return jsonb_build_object('kind', a.kind, 'title', a.title, 'body', a.body, 'link', a.link, 'tag', a.tag, 'subs', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)) from push_subs where member = a.member), '[]')); end $$;
create function public.push_dead(ids uuid[]) returns void language sql security definer set search_path to 'public' as $$ delete from push_subs where id = any (ids) $$;
-- The signing key is made once by the push function and locked in the vault. Nobody types it or sees it.
create function public.push_keys(fresh text default null) returns text language plpgsql security definer set search_path to '' as $$ begin perform pg_advisory_xact_lock(771204); if fresh is not null and not exists (select 1 from vault.secrets where name = 'musi_push_keys') then perform vault.create_secret(fresh, 'musi_push_keys'); end if; return (select decrypted_secret from vault.decrypted_secrets where name = 'musi_push_keys'); end $$;

revoke all on function public.alert_make(uuid, text, text, text, text, text, interval), public.alert_note(), public.alert_dm(), public.alert_call(), public.alert_group(), public.push_take(uuid), public.push_dead(uuid[]), public.push_keys(text), public.alert_mine(), public.alert_set(text[]), public.push_save(text, text, text), public.push_drop(text), public.alert_test(), public.alert_new(timestamptz) from public, anon, authenticated;
grant execute on function public.alert_mine(), public.alert_set(text[]), public.push_save(text, text, text), public.push_drop(text), public.alert_test(), public.alert_new(timestamptz) to authenticated;
grant execute on function public.push_take(uuid), public.push_dead(uuid[]), public.push_keys(text) to service_role;
select cron.schedule('musi-alerts-tidy', '50 4 * * *', $$delete from public.alerts where created_at < now() - interval '2 days'$$);
