-- The first 10 people on Musi get musi ULTRA for life, with a present that pops up once.
alter table public.founding add column gift_seen boolean not null default false;
create function public.first_ten(who uuid) returns void language plpgsql security definer set search_path = public as $$ begin
 if not exists (select 1 from founding where member = who and no <= 10) or exists (select 1 from entitlements where member = who and reason = 'First 10 on Musi') then return; end if;
 insert into entitlements (member, tier, source, reason) values (who, 'ultra', 'gift', 'First 10 on Musi'); insert into subscription_history (member, kind, tier) values (who, 'gifted', 'ultra'); insert into notifications (recipient, kind, body, link) values (who, 'plus', 'You were one of the first 10 people on Musi, so musi ULTRA is yours for life. Thank you!', '/ultra'); end $$;
create or replace function public.founding_claim() returns jsonb language plpgsql security definer set search_path = public as $$ declare n int; seen boolean; begin
 if not active() then return null; end if; select no, gift_seen into n, seen from founding where member = auth.uid(); if n is not null then return jsonb_build_object('no', n, 'new', false, 'gift', n <= 10 and not seen); end if;
 if exists (select 1 from profiles where id = auth.uid() and official) or not exists (select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null) then return null; end if;
 perform pg_advisory_xact_lock(710001); select coalesce(max(no), 0) + 1 into n from founding; if n > 1000 then return null; end if; insert into founding (no, member) values (n, auth.uid()); perform play_badge(auth.uid(), 'founding-member'); perform first_ten(auth.uid()); return jsonb_build_object('no', n, 'new', true, 'gift', n <= 10); end $$;
create function public.founding_opened() returns void language sql security definer set search_path = public as $$ update founding set gift_seen = true where member = auth.uid() $$;
revoke all on function public.first_ten(uuid), public.founding_opened() from public, anon, authenticated; grant execute on function public.founding_opened() to authenticated;
-- A different gift later on mustn't take this one away.
do $do$ declare s text := pg_get_functiondef('public.gift_premium(uuid,text,integer,text)'::regprocedure); k text := 'and reason not like ''musiVISION champion%'''; begin if position(k in s) = 0 then raise exception 'gift_premium has changed'; end if; execute replace(s, k, k || ' and reason <> ''First 10 on Musi'''); end $do$;
do $$ declare m uuid; begin for m in select member from public.founding where no <= 10 and member is not null loop perform public.first_ten(m); end loop; end $$;
