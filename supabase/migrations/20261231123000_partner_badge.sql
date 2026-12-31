-- Adds the Partner badge. Only admins can give badges.
do $do$ declare s text := pg_get_functiondef('public.set_badges(uuid,text[])'::regprocedure); begin
 if position($a$'gifted-sub','beta-tester']$a$ in s) = 0 or position('> 16' in s) = 0 then raise exception 'set_badges changed'; end if;
 execute replace(replace(s, $a$'gifted-sub','beta-tester']$a$, $a$'gifted-sub','beta-tester','partner']$a$), '> 16', '> 17'); end $do$;
