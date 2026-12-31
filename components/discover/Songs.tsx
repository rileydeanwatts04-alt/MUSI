"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Pause, Play, SkipForward, Trash2 } from "lucide-react";
import Avatar from "@/components/Avatar";
import { PlusBadge } from "@/components/Badges";
import { songUrl } from "@/lib/audio";
import { track } from "@/lib/premium";
import { songName, type Song } from "@/lib/explore";
// A list of songs with one player. When a song ends the next one starts.
export default function Songs({ list, ranked = false, extra, onDrop, label = "Songs" }: { list: Song[]; ranked?: boolean; extra?: (s: Song) => React.ReactNode; onDrop?: (s: Song) => void; label?: string }) {
  const [now, setNow] = useState(""), [on, setOn] = useState(false), audio = useRef<HTMLAudioElement>(null), song = list.find((s) => s.id === now), next = () => { const i = list.findIndex((s) => s.id === now); setNow(list[i + 1]?.id ?? ""); };
  useEffect(() => { if (!now) return setOn(false); audio.current?.play().catch(() => {}); track("play", [now]); }, [now]);
  const press = (id: string) => { if (id !== now) return setNow(id); const a = audio.current!; if (a.paused) a.play().catch(() => {}); else a.pause(); };
  return <div className="space-y-3"><ol aria-label={label} className="space-y-2">{list.map((s, i) => <li key={s.entry ?? s.day ?? s.id} className={`flex items-center gap-3 rounded-2xl p-3 ${s.id === now ? "bg-purple/25" : "bg-white/[.04]"}`}>{ranked && <b className={`w-7 shrink-0 text-center text-xl ${i < 3 ? "text-amber-300" : "text-slate-400"}`}>{i + 1}</b>}
    <button aria-label={`${s.id === now && on ? "Pause" : "Play"} ${songName(s)}`} onClick={() => press(s.id)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-purple">{s.id === now && on ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</button>
    <span className="min-w-0 flex-1"><b className="block truncate">{songName(s)}</b>{s.by && <span className="flex items-center gap-2 text-slate-400"><Link href={`/user?id=${s.by.id}`} className="truncate hover:underline">{s.by.name}</Link><PlusBadge tier={s.by.plus} /></span>}{extra?.(s)}</span>{s.by && <Avatar src={s.by.avatar || undefined} name={s.by.name} className="hidden h-10 w-10 sm:grid" />}{onDrop && <button aria-label={`Take out ${songName(s)}`} className="p-2 text-slate-400" onClick={() => onDrop(s)}><Trash2 size={17} /></button>}</li>)}</ol>
    {song && <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1c1628] p-3 shadow-2xl"><audio ref={audio} controls autoPlay src={songUrl(song.audio)} className="h-10 min-w-0 flex-1" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={next} onError={next} /><button aria-label="Next song" className="p-2" onClick={next}><SkipForward size={20} /></button></div>}</div>;
}
