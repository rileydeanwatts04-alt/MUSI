"use client";
import Link from "next/link";
import { ListPlus, Trash2 } from "lucide-react";
import { PlusBadge } from "@/components/Badges";
import { Cover } from "@/components/sig/SongCard";
import { asTrack, usePlayer } from "@/lib/player";
import { songName, type Song } from "@/lib/explore";
// A list of songs. They all play in the one player, and the rest of the list follows on.
export default function Songs({ list, ranked = false, extra, onDrop, label = "Songs" }: { list: Song[]; ranked?: boolean; extra?: (s: Song) => React.ReactNode; onDrop?: (s: Song) => void; label?: string }) {
  const now = usePlayer((s) => s.list[s.at]?.id), all = list.map(asTrack);
  return <ol aria-label={label} className="divide-y divide-line">{list.map((s, i) => <li key={s.entry ?? s.day ?? s.id} className="flex items-center gap-3 py-2.5">{ranked && <b className={`disp w-8 shrink-0 text-center !text-2xl ${i < 3 ? "text-white" : "text-slate-500"}`}>{i + 1}</b>}
    <Cover t={all[i]} list={all} at={i} className="h-14 w-14 rounded-md" /><span className="min-w-0 flex-1"><b className={`block truncate ${now === s.id ? "text-purple" : ""}`}>{songName(s)}</b>{s.by && <span className="flex items-center gap-2 text-slate-400"><Link href={`/user?id=${s.by.id}`} className="truncate hover:underline">{s.by.name}</Link><PlusBadge tier={s.by.plus} /></span>}{extra?.(s)}</span>
    {!!now && now !== s.id && <button aria-label={`Play ${songName(s)} later`} title="Play later" className="press p-2 text-slate-400 hover:text-white" onClick={() => usePlayer.getState().add(all[i])}><ListPlus size={20} /></button>}{onDrop && <button aria-label={`Take out ${songName(s)}`} className="p-2 text-slate-400" onClick={() => onDrop(s)}><Trash2 size={17} /></button>}</li>)}</ol>;
}
