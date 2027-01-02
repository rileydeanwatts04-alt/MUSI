-- Admins can add stories as the official Musi account, and see who has watched them.
create function public.story_runs(a uuid) returns boolean language sql stable security definer set search_path = public as $$ select a = auth.uid() or (is_admin() and exists (select 1 from profiles where id = a and official)) $$;
create function public.story_add_musi(j jsonb) returns uuid language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); m uuid; i uuid; begin
 if not is_admin() then raise exception 'Only admins can post as Musi'; end if; select id into m from profiles where official; if m is null then raise exception 'The Musi account is missing'; end if;
 if (select count(*) from stories where author = m and created_at > now() - interval '24 hours') >= 20 then raise exception 'Musi can add 20 stories a day'; end if;
 if coalesce(j->>'video', '') <> '' and (j->>'video') !~ ('^' || u || '/[A-Za-z0-9.-]{10,80}$') then raise exception 'That video isn’t yours'; end if;
 insert into stories (author, kind, image, video, words, look, who) values (m, j->>'kind', coalesce(j->>'image', ''), coalesce(j->>'video', ''), trim(coalesce(j->>'words', '')), coalesce(nullif(j->>'look', ''), 'violet'), coalesce(nullif(j->>'who', ''), 'everyone')) returning id into i;
 insert into official_edits (staff, what) values (u, 'story'); return i; end $$;
-- The same story functions as before, with "is it mine" widened to "do I run it", and the tray says which ring is Musi's.
do $do$ declare d text; n text; begin
 d := pg_get_functiondef('public.story_of(uuid)'::regprocedure); n := replace(d, 'when s.author = u then', 'when story_runs(s.author) then'); if n = d then raise exception 'story_of changed'; end if; execute n;
 d := pg_get_functiondef('public.story_viewers(uuid)'::regprocedure); n := replace(d, 's.author = auth.uid() and fine(p.id)', 'story_runs(s.author) and fine(p.id)'); if n = d then raise exception 'story_viewers changed'; end if; execute n;
 d := pg_get_functiondef('public.story_tray()'::regprocedure); n := replace(replace(replace(d, '''mine'', q.author = u)', '''mine'', q.author = u, ''musi'', q.official, ''runs'', story_runs(q.author))'), 'select s.author, p.name, p.avatar, count(*) n', 'select s.author, p.name, p.avatar, p.official, count(*) n'), 'group by s.author, p.name, p.avatar order', 'group by s.author, p.name, p.avatar, p.official order'); if n = d or n not like '%p.official order%' or n not like '%q.official%' then raise exception 'story_tray changed'; end if; execute n;
end $do$;
revoke all on function public.story_runs(uuid), public.story_add_musi(jsonb) from public, anon, authenticated; grant execute on function public.story_runs(uuid), public.story_add_musi(jsonb) to authenticated;
