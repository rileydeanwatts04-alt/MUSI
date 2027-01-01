"use client";
import { ExternalLink, Music2, Play, Plus, Trash2, User } from "lucide-react";
import { NAMES, openUrl, useSpotify, type Pick } from "@/lib/spotify";
export default function Card({ p, onDrop, onAdd, onMine, by, busy }: { p: Pick; onDrop?: () => void; onAdd?: () => void; onMine?: () => void; by?: React.ReactNode; busy?: boolean }) {
  const play = useSpotify((s) => s.play), r = { kind: p.kind, id: p.spotify_id, title: p.title }, artist = p.kind === "artist";
  return <li className="flex flex-col gap-3 rounded-[24px] border border-white/[.07] bg-[#15111e] p-4">
    <div className="flex items-center gap-3">{p.image ? <img src={p.image} alt="" loading="lazy" className={`h-16 w-16 shrink-0 object-cover ${artist ? "rounded-full" : "rounded-lg"}`} /> : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-line"><Music2 /></span>}
      <div className="min-w-0 flex-1"><b className="line-clamp-2 break-words">{p.title}</b><p className="text-sm text-slate-400">{NAMES[p.kind]} on Spotify{by && <> · {by}</>}</p></div>
      {onDrop && <button disabled={busy} aria-label={`Remove ${p.title}`} className="p-2 text-slate-400 hover:text-white" onClick={onDrop}><Trash2 size={18} /></button>}</div>
    <div className="mt-auto flex flex-wrap gap-2"><button className="chip !bg-purple !px-4 !py-2 font-semibold" aria-label={`Listen to ${p.title}`} onClick={() => play(r)}><Play size={16} />Listen</button>
      <a href={openUrl(r)} target="_blank" rel="noopener noreferrer" className="chip !px-4 !py-2" aria-label={`${artist ? "Follow" : "Open"} ${p.title} on Spotify`}><ExternalLink size={16} />{artist ? "Follow on Spotify" : "Open in Spotify"}</a>
      {onAdd && <button disabled={busy} className="chip !px-4 !py-2" aria-label={`Add ${p.title} to my list`} onClick={onAdd}><Plus size={16} />Add to mine</button>}
      {onMine && artist && <button disabled={busy} aria-pressed={p.mine} className={`chip !px-4 !py-2 ${p.mine ? "ring-2 ring-purple" : ""}`} onClick={onMine}><User size={16} />{p.mine ? "This is me" : "Is this you?"}</button>}</div></li>;
}
