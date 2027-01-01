"use client";
import { Pause, Play } from "lucide-react";
import { clock, usePlayer, type Track } from "@/lib/player";
import Art from "./Score";
import Seek from "./SeekLine";
// Artwork with a play button on it. Used everywhere a song can be started.
export function Cover({ t, list, at, className = "" }: { t: Track; list?: Track[]; at?: number; className?: string }) {
  const mine = usePlayer((s) => s.list[s.at]?.id === t.id), on = usePlayer((s) => s.on) && mine;
  return <button aria-label={`${on ? "Pause" : "Play"} ${t.title}`} onClick={() => usePlayer.getState().play(list ?? [t], at ?? 0)} className={`group relative block shrink-0 overflow-hidden ring-1 ring-white/10 ${className}`}><Art id={t.id} on={on} className="h-full w-full" /><span className={`absolute bottom-[5%] right-[5%] grid h-[clamp(1.5rem,24%,2.75rem)] w-[clamp(1.5rem,24%,2.75rem)] place-items-center rounded-full bg-purple text-white transition ${on ? "" : "group-hover:scale-110"}`}>{on ? <Pause className="h-1/2 w-1/2" fill="currentColor" strokeWidth={0} /> : <Play className="ml-[6%] h-1/2 w-1/2" fill="currentColor" strokeWidth={0} />}</span></button>;
}
// A song inside a post.
export default function SongCard({ t, list, at }: { t: Track; list?: Track[]; at?: number }) {
  const s = usePlayer(), mine = s.list[s.at]?.id === t.id;
  return <div className="flex items-center gap-4 rounded-2xl bg-white/[.05] p-3 ring-1 ring-white/5"><Cover t={t} list={list} at={at} className="h-20 w-20 rounded-xl" /><div className="min-w-0 flex-1"><b className="block truncate">{t.by}</b>{mine && s.bad && <span className="block text-sm text-slate-300">{s.bad}</span>}{mine ? <><Seek time={s.time} length={s.length} onSeek={s.seek} /><p className="-mt-1 flex justify-between text-xs tabular-nums text-slate-400"><span>{clock(s.time)}</span><span>{s.length ? clock(s.length) : ""}</span></p></> : <button onClick={() => usePlayer.getState().play(list ?? [t], at ?? 0)} className="mt-1 text-sm font-semibold text-purple">Listen to this</button>}</div></div>;
}
