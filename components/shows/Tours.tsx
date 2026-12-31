"use client";
import { useState } from "react";
import { main, useCall } from "@/lib/explore";
import { Grid, type Gig } from "./Bits";
const Dates = ({ q }: { q: string }) => { const { data, note } = useCall<Gig[]>("gig_find", { j: { q } }); return <><p role="status" className="empty:hidden">{note}</p>{data && (data.length ? <Grid list={data} /> : <p className="text-slate-400">No dates listed for “{q}”.</p>)}</>; };
export default function Tours() {
  const mine = useCall<Gig[]>("gig_find", { j: { following: true } }), [text, setText] = useState(""), [q, setQ] = useState(""), by = new Map<string, Gig[]>(); (mine.data ?? []).forEach((g) => by.set(g.by.id, [...(by.get(g.by.id) ?? []), g]));
  return <div className="space-y-6"><p className="text-slate-300">Every date from the artists you follow. Musi tells you when they add a new one.</p><p role="status" className="empty:hidden">{mine.note}</p>{Array.from(by.values()).map((l) => <section key={l[0].by.id} className="space-y-3"><h2 className="text-2xl font-bold">{l[0].by.name} <span className="text-base font-normal text-slate-400">{l.length} {l.length === 1 ? "date" : "dates"}</span></h2><Grid list={l} /></section>)}{mine.data && !by.size && <p className="glass p-5 text-slate-300">None of the artists you follow have dates coming up. Follow more artists and their gigs show here.</p>}
    <section className="space-y-4"><h2 className="text-2xl font-bold">Look someone up</h2><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setQ(text.trim()); }}><input type="search" aria-label="Artist or band" placeholder="Artist or band" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-line px-4 py-2.5" /><button className={main}>Search</button></form>{q && <Dates key={q} q={q} />}</section></div>;
}
