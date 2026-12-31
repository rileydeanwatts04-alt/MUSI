-- What goes in your own musiVISION artist passport. Only you can ask for it, and nothing shows before the country reveal.
create function public.vision_papers() returns jsonb language sql stable security definer set search_path = public as $$
 select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'country', e.country, 'song', e.song, 'year', v.year, 'title', v.title, 'issued', v.reveal_at, 'award', (select string_agg(kind, ',') from vision_awards where entry = e.id),
  'rounds', coalesce((select jsonb_agg(jsonb_build_object('kind', r.kind, 'name', r.name, 'starts', r.starts_at, 'done', r.starts_at <= now(), 'place', case when r.counted then a.place end, 'through', case when r.counted then a.through end) order by r.starts_at) from vision_acts a join vision_rounds r on r.id = a.round where a.entry = e.id), '[]')) order by v.created_at desc), '[]')
 from vision_entries e join visions v on v.id = e.vision where e.artist = auth.uid() and vision_shown(e) and active() $$;
revoke all on function public.vision_papers() from public, anon; grant execute on function public.vision_papers() to authenticated;
