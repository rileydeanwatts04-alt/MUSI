-- Lots of taps on a phone arrive together as one count, so a busy live doesn't send a request for every heart. At most 15 a second from each person, and never while the live is on hold.
alter table public.live_viewers add column hearted_at timestamptz;
create function public.live_hearts(l uuid, n integer) returns void language plpgsql security definer set search_path = public as $$ begin
 update live_viewers set hearted_at = now() where live = l and viewer = auth.uid() and not blocked and (hearted_at is null or hearted_at < now() - interval '900 milliseconds') and exists (select 1 from lives where id = l and ended_at is null and not held); if not found then return; end if;
 update lives set hearts = least(hearts + least(greatest(coalesce(n, 0), 0), 15), 1000000) where id = l; end $$;
revoke all on function public.live_hearts(uuid, integer) from public, anon; grant execute on function public.live_hearts(uuid, integer) to authenticated;
