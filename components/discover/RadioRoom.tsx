"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EyeOff, Heart, Pause, Play, SkipForward } from "lucide-react";
import Avatar from "@/components/Avatar";
import { Video, type Screen } from "@/components/sing/Bits";
import { db } from "@/lib/supabase";
import { songUrl } from "@/lib/audio";
import { track } from "@/lib/premium";
import { GENRES } from "@/lib/genres";
import { HITS, mix, type Hit } from "@/lib/hits";
import { call, songName, type Song } from "@/lib/explore";
type Item = { song: Song; hit?: undefined } | { hit: Hit; song?: undefined };
const ENOUGH = 10;
// Non-stop music. Members' songs always go first, and well-known ones keep it going when those run out.
// In Blind discovery it's only ever members, and the artist stays hidden until you've made up your mind.
export default function RadioRoom({ blind = false }: { blind?: boolean }) {
  const [genre, setGenre] = useState(""), [list, setList] = useState<Item[]>([]), [i, setI] = useState(-1), [on, setOn] = useState(false), [note, setNote] = useState(""), [seen, setSeen] = useState<Song | null>(null), [liked, setLiked] = useState(false), [none, setNone] = useState(false), audio = useRef<HTMLAudioElement>(null), screen = useRef<Screen>(null), misses = useRef(0), turn = useRef(0), item = list[i], song = item?.song, hit = item?.hit, show = blind ? seen : song, started = !!list.length;
  const start = useCallback(async (g: string, last?: Item) => {
    const n = ++turn.current; setNote("Finding songs…"); const { data, error } = await call<Song[]>("radio", { genre: g, blind }); if (n !== turn.current) return; const l = data ?? []; if (l.length > 1 && l[0].id === last?.song?.id) l.push(l.shift()!);
    // With plenty of members' songs it's members only. Otherwise well-known songs come after them, for as long as someone listens.
    const all: Item[] = [...l.map((s) => ({ song: s })), ...(blind || l.length >= ENOUGH ? [] : mix(g, last?.hit?.artist).map((h) => ({ hit: h })))]; misses.current = 0; setNone(!l.length); setList(all); setI(all.length ? 0 : -1); setSeen(null); setLiked(false);
    setNote(all.length ? (g && !l.length && !HITS.some((h) => h.genres.includes(g)) ? `No ${g} songs yet, so here’s a bit of everything.` : "") : error || (g ? `No ${g} songs yet. Try another genre.` : "No songs yet. Post one in Community and it’ll play here.")); }, [blind]);
  useEffect(() => { if (song) { screen.current?.stop(); audio.current?.play().catch(() => {}); track("play", [song.id]); } else if (hit) { setOn(false); screen.current?.load(hit.video, 0, true); } }, [song, hit]);
  const next = () => { setSeen(null); setLiked(false); setOn(false); if (i + 1 < list.length) setI(i + 1); else start(genre, item); };
  // A video that won't play here is skipped. If several fail in a row it's probably the internet, so it stops trying.
  const skip = () => { if (++misses.current > 4) return setNote("The songs aren’t loading. Check your internet, then press next."); setTimeout(next, 900); };
  const reveal = async () => { const { data, error } = await call<Song>("unveil", { p: song!.id }); if (data) setSeen(data); else setNote(error || "That song isn’t there any more."); };
  const love = async () => { const { error } = await db!.from("likes").insert({ post: song!.id }); if (error && error.code !== "23505") return setNote(error.message); setLiked(true); if (blind) reveal(); };
  const pause = () => { if (hit) return on ? screen.current?.pause() : screen.current?.play(); if (audio.current!.paused) audio.current!.play().catch(() => {}); else audio.current!.pause(); };
  return <div className="space-y-5" data-playing={on || undefined}><p className="text-slate-300">{blind ? "Hear a song with no name, face or follower count. Decide first, then see who made it." : "Non-stop music. Songs by Musi members come first, then songs you’ll know."}</p><label className="block font-semibold">Genre <select className="ml-2 rounded-full bg-line px-4 py-2 font-normal" value={genre} onChange={(e) => { setGenre(e.target.value); if (started) start(e.target.value); }}><option value="">Everything</option>{GENRES.map((g) => <option key={g}>{g}</option>)}</select></label>
    <section className="pl-hero grid min-h-80 place-items-center gap-5 rounded-[32px] p-5 text-center sm:p-8">
      {started && !blind && <div className={hit ? "w-full max-w-2xl" : "hidden"}><Video ref={screen} title="Music video from YouTube" onEnd={next} onBad={skip} onState={(p) => { if (hit) { setOn(p); if (p) { misses.current = 0; setNote(""); } } }} /></div>}
      {item ? <>{song && <div className={`grid h-36 w-36 place-items-center rounded-full bg-black/40 ring-4 ring-white/20 ${on ? "animate-[spin_9s_linear_infinite] motion-reduce:animate-none" : ""}`}>{show?.by ? <Avatar src={show.by.avatar || undefined} name={show.by.name} className="h-28 w-28 text-4xl" /> : <EyeOff size={44} />}</div>}
        <div aria-live="polite" className="max-w-full">{hit ? <><b className="block break-words text-2xl">{hit.song}</b><span className="text-lg">{hit.artist}</span></> : <><b className="block break-words text-2xl">{show ? songName(show) : "Who made this?"}</b>{show?.by && <Link href={`/user?id=${show.by.id}`} className="underline">{show.by.name}</Link>}</>}</div>
        {song && <audio ref={audio} autoPlay src={songUrl(song.audio)} onPlay={() => { misses.current = 0; setOn(true); }} onPause={() => setOn(false)} onEnded={() => (blind && !seen ? reveal() : next())} onError={skip} />}
        <div className="flex flex-wrap items-center justify-center gap-3">{song && <button aria-label={liked ? "Liked" : "Like this song"} disabled={liked} onClick={love} className="rounded-full bg-black/40 p-4"><Heart size={22} className={liked ? "fill-pink-500 text-pink-500" : ""} /></button>}<button aria-label={on ? "Pause" : "Play"} onClick={pause} className="rounded-full bg-white p-5 text-[#4c1d95]">{on ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button><button aria-label="Next song" onClick={() => { misses.current = 0; next(); }} className="rounded-full bg-black/40 p-4"><SkipForward size={22} /></button>{blind && !seen && <button className="chip !bg-white !px-5 !py-3 font-semibold !text-[#4c1d95]" onClick={reveal}>Show me who</button>}</div></>
        : <button className="flex items-center gap-3 rounded-full bg-white px-8 py-4 text-lg font-bold text-[#4c1d95]" onClick={() => start(genre)}><Play fill="currentColor" />{blind ? "Play me something" : "Start the radio"}</button>}</section><p role="status" className="empty:hidden">{note}</p>
    {hit && <div className="glass flex flex-wrap items-center gap-4 p-5"><p className="min-w-0 flex-1 basis-60"><b className="block text-lg">Want to be on the radio?</b>{none ? "Nobody on Musi has a song here yet. Post yours and it plays before all of these." : "Post your song and it plays before all of these."}</p><Link href="/community" className="rounded-full bg-purple px-6 py-3 font-semibold">Post a song</Link></div>}
    {hit && <p className="text-sm text-slate-400">These are official videos in YouTube’s player, sometimes with adverts. The artists aren’t connected to Musi. By watching you agree to the <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a>.</p>}</div>;
}
