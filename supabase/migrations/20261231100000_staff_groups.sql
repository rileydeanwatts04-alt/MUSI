-- 1. Groups can be private (invite only) or open. Group chats start private, communities start open.
alter table public.groups drop constraint groups_kind_check;
alter table public.groups add constraint groups_kind_check check (kind in ('community','chat','staff'));
alter table public.groups add column private boolean;
update public.groups set private = (kind <> 'community');
create function public.group_private() returns trigger language plpgsql set search_path = public as $$ begin new.private := coalesce(new.private, new.kind <> 'community'); return new; end $$;
create trigger group_private before insert or update of private on public.groups for each row execute function group_private();
alter table public.groups alter column private set not null;
alter table public.groups add constraint groups_staff_private check (kind <> 'staff' or private);
create unique index groups_one_staff on public.groups (kind) where kind = 'staff';
grant insert (private), update (private) on public.groups to authenticated;

-- 2. Staff visits. An admin gives a reason, members can see it, and every visit is kept. Visits end by themselves after a day.
create table public.group_visits (
  id uuid primary key default gen_random_uuid(),
  grp uuid references public.groups(id) on delete set null,
  group_name text not null,
  admin uuid references public.profiles(id) on delete set null,
  why text not null check (why in ('Harassment or hate','Spam or scams','Sexual or violent content','Someone might be in danger','Stolen music or images','Someone asked for help')),
  note text not null default '' check (length(note) <= 500),
  started_at timestamptz not null default now(),
  until timestamptz not null default now() + interval '24 hours'
);
create index group_visits_grp on public.group_visits (grp, started_at desc);
alter table public.group_visits enable row level security;
revoke all on public.group_visits from anon, authenticated;
grant select on public.group_visits to authenticated;
create policy see on public.group_visits for select to authenticated using (is_admin());

-- What someone is in a group: owner, mod, member, or staff while visiting. The staff chat only ever counts for current admins.
create or replace function public.group_role(g uuid) returns text language sql stable security definer set search_path = public as $$
 select case when x.kind = 'staff' and not is_admin() then null when m.role in ('owner','mod') then m.role
  when x.kind <> 'staff' and is_admin() and exists (select 1 from group_visits v where v.grp = g and v.admin = auth.uid() and v.until > now()) then 'staff' else m.role end
 from groups x left join group_members m on m.grp = x.id and m.member = auth.uid() and not m.banned where x.id = g $$;
create or replace function public.group_seen(g uuid) returns boolean language sql stable security definer set search_path = public as $$
 select exists (select 1 from groups where id = g and not private) or group_role(g) is not null or exists (select 1 from group_invites i join groups x on x.id = i.grp where i.grp = g and i.person = auth.uid() and x.kind <> 'staff') $$;

create or replace function public.find_groups(q text) returns table(id uuid, name text, about text, topic text, members bigint) language sql stable security definer set search_path = public as $$
 select g.id, g.name, g.about, g.topic, (select count(*) from group_members x where x.grp = g.id and not x.banned) from groups g where auth.uid() is not null and not g.private and not blocked_with(g.owner) and not exists (select 1 from group_members m where m.grp = g.id and m.member = auth.uid()) and (coalesce(q,'') = '' or position(lower(q) in lower(g.name || ' ' || g.topic || ' ' || g.about)) > 0) order by 5 desc limit 60 $$;

create or replace function public.join_group(g uuid) returns void language plpgsql security definer set search_path = public as $$ declare x groups; most int; begin
 if not active() then raise exception 'Your account can’t do this right now'; end if; select * into x from groups where id = g for update;
 if x.id is null or x.kind = 'staff' or (x.private and not exists (select 1 from group_invites where grp = g and person = auth.uid())) then raise exception 'You need an invite to join'; end if;
 if blocked_with(x.owner) or exists (select 1 from group_members where grp = g and member = auth.uid() and banned) then raise exception 'You can’t join this group'; end if;
 most := case x.kind when 'chat' then 50 else 5000 end;
 if (select count(*) from group_members where grp = g and not banned) >= most then raise exception 'This group is full'; end if;
 insert into group_members (grp, member) values (g, auth.uid()) on conflict do nothing; delete from group_invites where grp = g and person = auth.uid(); end $$;

create or replace function public.group_manage(g uuid, who uuid, act text) returns void language plpgsql security definer set search_path = public as $$ declare mine text := group_role(g); theirs text; begin
 if (select kind from groups where id = g) = 'staff' then raise exception 'The founder chooses staff in the admin panel'; end if;
 select role into theirs from group_members where grp = g and member = who;
 if mine is null or theirs is null or theirs = 'owner' or who = auth.uid() or not (mine = 'owner' or (mine = 'mod' and theirs = 'member' and act = 'remove') or (mine = 'staff' and act = 'remove')) then raise exception 'You can’t do that here'; end if;
 if act = 'remove' then update group_members set banned = true, role = 'member' where grp = g and member = who; elsif act in ('mod','member') then update group_members set role = act where grp = g and member = who and not banned; else raise exception 'Unknown action'; end if; end $$;

create or replace function public.group_play(g uuid, p uuid) returns void language plpgsql security definer set search_path = public as $$ declare r text := group_role(g); k text; begin
 select kind into k from groups where id = g; if r is null or r = 'staff' or (k = 'community' and r = 'member') then raise exception 'Only the people running this community can start a listening party'; end if;
 if p is not null and not exists (select 1 from posts where id = p and audio <> '' and not removed and not plus_only and not blocked_with(author)) then raise exception 'Pick a post with music in it that everyone can hear'; end if;
 update groups set playing = p, playing_at = (case when p is null then null else now() + interval '5 seconds' end) where id = g; end $$;

drop policy start on public.groups;
create policy start on public.groups for insert to authenticated with check (owner = (select auth.uid()) and kind <> 'staff' and active() and group_room());
drop policy remove on public.groups;
create policy remove on public.groups for delete to authenticated using (kind <> 'staff' and (owner = (select auth.uid()) or (kind = 'community' and not private and is_admin())));
drop policy leave on public.group_members;
create policy leave on public.group_members for delete to authenticated using (member = (select auth.uid()) and role <> 'owner' and not banned and not exists (select 1 from groups s where s.id = grp and s.kind = 'staff'));
drop policy see on public.group_messages;
create policy see on public.group_messages for select to authenticated using (group_role(grp) is not null and (group_role(grp) = 'staff' or not blocked_with(author)));
drop policy unsay on public.group_messages;
create policy unsay on public.group_messages for delete to authenticated using (author = (select auth.uid()) or group_role(grp) in ('owner','mod','staff'));

create function public.staff_enter(g uuid, reason text, private_note text default '') returns void language plpgsql security definer set search_path = public as $$ declare x groups; n int; begin
 if not is_admin() then raise exception 'Only admins can do this'; end if;
 select * into x from groups where id = g for update; if x.id is null or x.kind = 'staff' then raise exception 'That group is no longer there'; end if;
 if exists (select 1 from group_visits where grp = g and admin = auth.uid() and until > now()) then return; end if;
 insert into group_visits (grp, group_name, admin, why, note) values (g, x.name, auth.uid(), reason, trim(coalesce(private_note,'')));
 select count(*) into n from group_members where grp = g and not banned;
 insert into notifications (recipient, kind, body, grp) select member, 'group', 'Musi staff came into “' || x.name || '” to look into a problem: ' || reason, g from group_members where grp = g and not banned and member <> auth.uid() and (n <= 50 or role <> 'member'); end $$;
create function public.staff_leave(g uuid) returns void language sql security definer set search_path = public as $$ update group_visits set until = now() where grp = g and admin = auth.uid() and until > now() $$;

-- What members see about staff in their group. The private note is never included.
create function public.group_staff(g uuid) returns jsonb language sql stable security definer set search_path = public as $$
 select jsonb_build_object('role', group_role(g), 'visits', coalesce((select jsonb_agg(q) from (select v.id, coalesce(p.name,'Musi staff') as name, v.why, v.started_at as at, v.until > now() and p.role in ('admin','founder') as here, v.admin = auth.uid() as me from group_visits v left join profiles p on p.id = v.admin where v.grp = g order by v.started_at desc limit 10) q), '[]')) where group_role(g) is not null $$;

-- For the admin panel: find any group by name, but not what is said in it.
create function public.staff_groups(q text) returns table(id uuid, name text, kind text, private boolean, owner text, members bigint) language sql stable security definer set search_path = public as $$
 select g.id, g.name, g.kind, g.private, p.name, (select count(*) from group_members m where m.grp = g.id and not m.banned) from groups g join profiles p on p.id = g.owner where is_admin() and g.kind <> 'staff' and (coalesce(q,'') = '' or position(lower(q) in lower(g.name || ' ' || p.name)) > 0) order by g.created_at desc limit 40 $$;
create function public.flag_group(f uuid) returns table(id uuid, name text) language sql stable security definer set search_path = public as $$
 select g.id, g.name from flags x join groups g on g.id = case x.kind when 'group' then x.ref when 'message' then (select grp from group_messages m where m.id = x.ref) end where x.id = f and is_admin() $$;
revoke all on function public.staff_enter(uuid,text,text), public.staff_leave(uuid), public.group_staff(uuid), public.staff_groups(text), public.flag_group(uuid), public.group_private() from public, anon;
grant execute on function public.staff_enter(uuid,text,text), public.staff_leave(uuid), public.group_staff(uuid), public.staff_groups(text), public.flag_group(uuid) to authenticated;

-- 3. The staff chat. Admins are added and removed by themselves when the founder changes their role.
insert into public.groups (owner, kind, name, about) select id, 'staff', 'Musi staff', 'Only admins and the founder can see this.' from public.profiles where role = 'founder' order by created_at limit 1;
insert into public.group_members (grp, member) select g.id, p.id from public.groups g, public.profiles p where g.kind = 'staff' and p.role in ('admin','founder') on conflict do nothing;
create function public.staff_sync() returns trigger language plpgsql security definer set search_path = public as $$ declare s uuid; begin
 select id into s from groups where kind = 'staff'; if s is null then return new; end if;
 if new.role in ('admin','founder') then insert into group_members (grp, member) values (s, new.id) on conflict do nothing;
 else delete from group_members where grp = s and member = new.id and role <> 'owner'; update group_visits set until = now() where admin = new.id and until > now(); end if; return new; end $$;
revoke all on function public.staff_sync() from public, anon, authenticated;
create trigger staff_sync after insert or update of role on public.profiles for each row execute function staff_sync();
