-- Hit or Miss: members say whether they love a well-known song. Powers the members' chart and taste matches.
create table public.hit_votes (member uuid not null references public.profiles(id) on delete cascade, video text not null check (video ~ '^[A-Za-z0-9_-]{11}$'), hot boolean not null, at timestamptz not null default now(), primary key (member, video)); create index hit_votes_video on public.hit_votes (video) where hot;
alter table public.hit_votes enable row level security; revoke all on public.hit_votes from anon, authenticated;
create function public.hit_vote(v text, hot_ boolean) returns void language plpgsql security definer set search_path = public as $$ begin
 perform play_ok(); if hot_ is null then delete from hit_votes where member = auth.uid() and video = v; return; end if;
 if (select count(*) from hit_votes where member = auth.uid()) >= 1000 then raise exception 'That’s a lot of votes. Take a break.'; end if;
 insert into hit_votes values (auth.uid(), v, hot_) on conflict (member, video) do update set hot = excluded.hot, at = now(); end $$;
-- Totals only. Nobody can see who voted for what.
create function public.hit_chart() returns jsonb language plpgsql stable security definer set search_path = public as $$ begin
 if not active() then raise exception 'Sign in first'; end if;
 return jsonb_build_object('mine', coalesce((select jsonb_object_agg(video, hot) from hit_votes where member = auth.uid()), '{}'),
  'top', coalesce((select jsonb_agg(jsonb_build_object('video', q.video, 'n', q.n) order by q.n desc, q.last desc) from (select video, count(*) n, max(at) last from hit_votes where hot group by video order by 2 desc, 3 desc limit 20) q), '[]')); end $$;
-- Only people who've both turned on Match, and only once they've judged five of the same songs.
create function public.hit_twins() returns jsonb language plpgsql stable security definer set search_path = public as $$ begin
 if not active() or not exists (select 1 from profiles where id = auth.uid() and twins) then return '[]'; end if;
 return coalesce((select jsonb_agg(artist_card(q.member) || jsonb_build_object('score', q.s, 'same', q.n) order by q.s desc, q.n desc) from (select b.member, count(*) n, round(100.0 * count(*) filter (where a.hot = b.hot) / count(*)) s from hit_votes a join hit_votes b on b.video = a.video and b.member <> a.member join profiles p on p.id = b.member and p.twins where a.member = auth.uid() and fine(b.member) group by b.member having count(*) >= 5 order by 3 desc, 2 desc limit 12) q), '[]'); end $$;
revoke all on function public.hit_vote(text,boolean), public.hit_chart(), public.hit_twins() from public, anon; grant execute on function public.hit_vote(text,boolean), public.hit_chart(), public.hit_twins() to authenticated;
