-- Giving someone the council badge puts them on the council, and taking it away takes them off, so the two always match.
do $do$ declare s text := pg_get_functiondef('public.set_badges(uuid,text[])'::regprocedure); a text := 'update profiles set badges = list where id = target;'; begin if position(a in s) = 0 then raise exception 'set_badges changed'; end if;
 execute replace(s, a, a || ' if ''musivision-council'' = any (list) then perform vision_seat(target, true); elsif exists (select 1 from vision_council where member = target) then perform vision_seat(target, false); end if;'); end $do$;
