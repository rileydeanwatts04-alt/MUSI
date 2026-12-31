"use client";
import { useState } from "react";
import { Lock } from "lucide-react";
import Songs from "@/components/discover/Songs";
import { call, songName, useCall, type Song } from "@/lib/explore";
import { Say, day, plural } from "./Bits";
type Heard = Song & { day: string; heard: string; first: boolean };
export default function History() {
  const { data, note, load } = useCall<Heard[]>("listening_history"), [find, setFind] = useState(""), [say, setSay] = useState(""), q = find.trim().toLowerCase(), list = data?.filter((s) => !q || `${songName(s)} ${s.by?.name}`.toLowerCase().includes(q)) ?? [], days = Array.from(new Set(list.map((s) => s.day))), artists = new Set(data?.map((s) => s.by?.id)).size;
  return <div className="space-y-5"><p className="flex items-start gap-2 text-slate-300"><Lock size={18} className="mt-1 shrink-0" aria-hidden />Every song you’ve played on Musi. Only you can see this. Artists see how many plays they get, never who played them.</p><Say>{say}</Say><p role="status" className="empty:hidden">{note}</p>
    {!!data?.length && <><section className="grid grid-cols-3 gap-3 text-center">{[[new Set(data.map((s) => s.id)).size, "songs"], [artists, "artists"], [new Set(data.map((s) => s.day)).size, "days"]].map(([n, l]) => <p key={l} className="glass p-4"><b className="block text-3xl font-extrabold">{n}</b>{l}</p>)}</section><input type="search" aria-label="Search your history" placeholder="Search your history" value={find} onChange={(e) => setFind(e.target.value)} className="w-full rounded-xl bg-line px-4 py-3" /></>}
    {days.map((d) => { const l = list.filter((s) => s.day === d); return <section key={d} className="space-y-3"><h2 className="text-xl font-bold">{day(d)} <span className="text-base font-normal text-slate-400">{plural(l.length, "song")}</span></h2><Songs label={`Played on ${day(d)}`} list={l.map((s) => ({ ...s, entry: s.day + s.id }))} extra={(s) => (s as Heard).first && <span className="text-emerald-300">First time hearing them</span>} /></section>; })}
    {data && !data.length && <p className="text-slate-400">Nothing yet. Play a song anywhere on Musi and it’ll be here.</p>}{!!q && !list.length && <p className="text-slate-400">Nothing matches that.</p>}
    {!!data?.length && <button className="text-slate-400 underline" onClick={async () => { if (!confirm("Clear your listening history? You can’t get it back. Artists keep their play counts.")) return; const { error } = await call("history_clear"); setSay(error || "Cleared."); load(); }}>Clear my history</button>}</div>;
}
