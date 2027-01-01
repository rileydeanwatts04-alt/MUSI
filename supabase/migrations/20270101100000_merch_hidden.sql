-- While the shop's closed, only the founder sees what's in it.
do $do$ declare s text; a text := 'from merch_items where on_ or f)'; begin s := pg_get_functiondef('public.merch_get()'::regprocedure); if strpos(s, a) = 0 then raise exception 'merch_get'; end if; execute replace(s, a, 'from merch_items where f or (on_ and (select open_ from merch_state)))'); end $do$;
