-- Everyone can be booked unless they've turned it off. The Musi account, banned and blocked people can't be.
create function public.bookable(who uuid) returns boolean language sql stable security definer set search_path = public as $$ select fine(who) and not exists (select 1 from booking_cards where member = who and not open) $$;
revoke all on function public.bookable(uuid) from public, anon, authenticated;
do $do$ declare s text; a text; begin
 s := pg_get_functiondef('public.profile_extras(uuid)'::regprocedure); a := $a$exists (select 1 from booking_cards where member = who and open and not blocked_with(who))$a$; if position(a in s) = 0 then raise exception 'profile_extras changed'; end if; execute replace(s, a, 'bookable(who)');
 s := pg_get_functiondef('public.booking_ask(uuid,jsonb)'::regprocedure); a := $a$not fine(who) or not exists (select 1 from booking_cards where member = who and open)$a$; if position(a in s) = 0 then raise exception 'booking_ask changed'; end if; execute replace(s, a, 'not bookable(who)');
end $do$;
