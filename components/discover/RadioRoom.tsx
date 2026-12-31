"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EyeOff, Heart, Pause, Play, SkipForward } from "lucide-react";
import Avatar from "@/components/Avatar";
import { db } from "@/lib/supabase";
import { songUrl } from "@/lib/audio";
import { track } from "@/lib/premium";
import { GENRES } from "@/lib/genres";
import { call, songName, type Song } from "@/lib/explore";
// Non-stop songs from members. In Blind discovery the artist stays hidden until you've made up your mind.
export default function RadioRoom({ blind = false }: { blind?: boolean }) {
  const [genre, setGenre] = useState(""), [list, setList] = useState<Song[]>([]), [i, setI] = useState(-1), [on, setOn] = useState(false), [note, setNote] = useState(""), [seen, setSeen] = useState<Song | null>(null), [liked, setLiked] = useState(false), audio = useRef<HTMLAudioElement>(null), song = list[i], show = blind ? seen : song;
  const start = useCallback(async (g: string, skip = "") => { setNote("Finding songs…"); const { data, error } = await call<Song[]>("radio", { genre: g, blind }), l = data ?? []; if (l.length > 1 && l[0].id === skip) l.push(l.shift()!); setList(l); setI(l.length ? 0 : -1); setSeen(null); setLiked(false); setNote(error || (l.length ? "" : g ? `No ${g} songs yet. Try another genre.` : "No songs yet. Post one in Community and it’ll play here.")); }, [blind]);
  useEffect(() => { if (song) { audio.current?.play().catch(() => {}); track("play", [song.id]); } }, [song]);
  const next = () => { setSeen(null); setLiked(false); if (i + 1 < list.length) setI(i + 1); else start(genre, song?.id); };
  const reveal = async () => { const { data, error } = await call<Song>("unveil", { p: song.id }); if (data) setSeen(data); else setNote(error || "That song isn’t there any more."); };
  const love = async () => { const { error } = await db!.from("likes").insert({ post: song.id }); if (error && error.code !== "23505") return setNote(error.message); setLiked(true); if (blind) reveal(); };
  return <div className="space-y-5"><p className="text-slate-300">{blind ? "Hear a song with no name, face or follower count. Decide first, then see who made it." : "Non-stop songs by Musi members, in a new order every time."}</p><label className="block font-semibold">Genre <select className="ml-2 rounded-full bg-line px-4 py-2 font-normal" value={genre} onChange={(e) => { setGenre(e.target.value); if (song) start(e.target.value); }}><option value="">Everything</option>{GENRES.map((g) => <option key={g}>{g}</option>)}</select></label>
    <section className="pl-hero grid min-h-80 place-items-center gap-5 rounded-[32px] p-8 text-center">{song ? <><div className={`grid h-36 w-36 place-items-center rounded-full bg-black/40 ring-4 ring-white/20 ${on ? "animate-[spin_9s_linear_infinite] motion-reduce:animate-none" : ""}`}>{show?.by ? <Avatar src={show.by.avatar || undefined} name={show.by.name} className="h-28 w-28 text-4xl" /> : <EyeOff size={44} />}</div>
      <div aria-live="polite" className="max-w-full"><b className="block break-words text-2xl">{show ? songName(show) : "Who made this?"}</b>{show?.by && <Link href={`/user?id=${show.by.id}`} className="underline">{show.by.name}</Link>}</div>
      <audio ref={audio} autoPlay src={songUrl(song.audio)} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => (blind && !seen ? reveal() : next())} onError={next} />
      <div className="flex flex-wrap items-center justify-center gap-3"><button aria-label={liked ? "Liked" : "Like this song"} disabled={liked} onClick={love} className="rounded-full bg-black/40 p-4"><Heart size={22} className={liked ? "fill-pink-500 text-pink-500" : ""} /></button><button aria-label={on ? "Pause" : "Play"} onClick={() => (audio.current!.paused ? audio.current!.play().catch(() => {}) : audio.current!.pause())} className="rounded-full bg-white p-5 text-[#4c1d95]">{on ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button><button aria-label="Next song" onClick={next} className="rounded-full bg-black/40 p-4"><SkipForward size={22} /></button>{blind && !seen && <button className="chip !bg-white !px-5 !py-3 font-semibold !text-[#4c1d95]" onClick={reveal}>Show me who</button>}</div></>
      : <button className="flex items-center gap-3 rounded-full bg-white px-8 py-4 text-lg font-bold text-[#4c1d95]" onClick={() => start(genre)}><Play fill="currentColor" />{blind ? "Play me something" : "Start the radio"}</button>}</section><p role="status" className="empty:hidden">{note}</p></div>;
}
