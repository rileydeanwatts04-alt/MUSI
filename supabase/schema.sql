create table profiles (id uuid primary key references auth.users on delete cascade, name text not null default 'New member' check (length(name) between 1 and 40),
  role text not null default 'member' check (role in ('member','admin','founder')), banned_until timestamptz, created_at timestamptz not null default now());
create table posts (id uuid primary key default gen_random_uuid(), author uuid not null default auth.uid() references profiles on delete cascade,
  body text not null check (length(body) between 1 and 1000), removed boolean not null default false, created_at timestamptz not null default now());
create table likes (post uuid references posts on delete cascade, author uuid default auth.uid() references profiles on delete cascade, primary key (post, author));
create table comments (id uuid primary key default gen_random_uuid(), post uuid not null references posts on delete cascade,
  author uuid not null default auth.uid() references profiles on delete cascade, body text not null check (length(body) between 1 and 500), created_at timestamptz not null default now());
create table reports (id uuid primary key default gen_random_uuid(), post uuid not null references posts on delete cascade,
  author uuid not null default auth.uid() references profiles on delete cascade, reason text not null check (length(reason) <= 200), done boolean not null default false, unique (post, author));
create table gigs (id uuid primary key default gen_random_uuid(), author uuid not null default auth.uid() references profiles on delete cascade,
  title text not null check (length(title) between 1 and 100), venue text not null, town text not null, starts_at timestamptz not null, genre text not null default '', price text not null default '', link text not null default '' check (link = '' or link like 'https://%'));
create index on posts (created_at desc); create index on gigs (starts_at);

create function new_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into profiles (id, name) values (new.id, coalesce(nullif(left(new.raw_user_meta_data->>'name', 40), ''), 'New member')); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_profile();
create function is_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from profiles where id = auth.uid() and role in ('admin','founder') and (banned_until is null or banned_until < now())) $$;
create function active() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from profiles where id = auth.uid() and (banned_until is null or banned_until < now())) $$;
-- Admins ban people; only the founder changes roles.
create function moderate_user(target uuid, new_role text, until timestamptz) returns void language plpgsql security definer set search_path = public as $$
declare mine text; theirs text;
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  select role into mine from profiles where id = auth.uid(); select role into theirs from profiles where id = target;
  if theirs = 'founder' or (mine <> 'founder' and (theirs = 'admin' or new_role <> theirs)) or new_role = 'founder' then raise exception 'not allowed'; end if;
  update profiles set role = new_role, banned_until = until where id = target;
end $$;

alter table profiles enable row level security; alter table posts enable row level security; alter table likes enable row level security;
alter table comments enable row level security; alter table reports enable row level security; alter table gigs enable row level security;
create policy read on profiles for select to authenticated using (true);
create policy own on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on profiles from anon, authenticated; grant update (name) on profiles to authenticated;
create policy read on posts for select to authenticated using (not removed or is_admin());
create policy add on posts for insert to authenticated with check (author = auth.uid() and active() and not removed);
create policy moderate on posts for update to authenticated using (is_admin());
create policy drop_own on posts for delete to authenticated using (author = auth.uid());
create policy read on likes for select to authenticated using (true);
create policy add on likes for insert to authenticated with check (author = auth.uid() and active());
create policy drop_own on likes for delete to authenticated using (author = auth.uid());
create policy read on comments for select to authenticated using (true);
create policy add on comments for insert to authenticated with check (author = auth.uid() and active());
create policy drop_own on comments for delete to authenticated using (author = auth.uid() or is_admin());
create policy add on reports for insert to authenticated with check (author = auth.uid() and active() and not done);
create policy read on reports for select to authenticated using (is_admin());
create policy resolve on reports for update to authenticated using (is_admin());
create policy read on gigs for select to anon, authenticated using (true);
create policy add on gigs for insert to authenticated with check (author = auth.uid() and active());
create policy edit on gigs for update to authenticated using (author = auth.uid() and active()) with check (author = auth.uid());
create policy remove on gigs for delete to authenticated using (author = auth.uid() or is_admin());
create table support_requests (id uuid primary key default gen_random_uuid(), email text not null, subject text not null, message text not null, status text not null default 'open' check (status in ('open','in progress','resolved')), created_at timestamptz not null default now());
alter table support_requests enable row level security;
create policy read on support_requests for select to authenticated using (is_admin());
create policy resolve on support_requests for update to authenticated using (is_admin());
alter table gigs add column if not exists address text not null default '', add column if not exists type text not null default 'Concerts',
  add column if not exists description text not null default '' check (length(description) <= 1000), add column if not exists poster text not null default '' check (length(poster) < 200000 and (poster = '' or poster like 'data:image/jpeg;%')),
  alter column genre set default '';
