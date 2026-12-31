"use client";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useCall } from "@/lib/explore";
import { type Tune } from "@/lib/sing";
import { db } from "@/lib/supabase";
import { Credit, Name, thumb } from "./Bits";
import { Say } from "@/components/fans/Bits";
type Found = { total: number; full: boolean; songs: Tune[] };
// The song list, used to sing and to add a song to a room.
export default function Songs({ go, onPick }: { go: string; onPick: (s: Tune) => void }) {
  const [text, setText] = useState(""), [q, setQ] = useState(""), [link, setLink] = useState(""), [say, setSay] = useState(""), [busy, setBusy] = useState(false), { data, note } = useCall<Found>("sing_find", { words: q }), [keep, setKeep] = useState<Found | null>(null);
  useEffect(() => { const t = setTimeout(() => setQ(text.trim()), 300); return () => clearTimeout(t); }, [text]);
  useEffect(() => { if (data) setKeep(data); }, [data]);
  const list = data ?? keep;
  const add = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setSay("Checking with YouTube…"); const { data: d, error } = await db!.functions.invoke("karaoke", { body: { link } }); setBusy(false); const x = d as { song?: Tune; error?: string } | null; if (error || !x || x.error || !x.song) return setSay(x?.error ?? "Couldn’t reach Musi. Try again."); setLink(""); setSay(`${x.song.song} is in Musi now.`); setText(x.song.song); };
  return <section className="space-y-5"><label className="flex items-center gap-3 rounded-full bg-line px-5"><Search size={20} className="shrink-0 text-slate-300" /><span className="sr-only">Search songs</span><input type="search" value={text} maxLength={80} onChange={(e) => setText(e.target.value)} placeholder="Song or artist" className="min-w-0 flex-1 bg-transparent py-3.5 text-lg outline-none" /></label>
    {list && <p className="text-slate-300">{list.total.toLocaleString("en-GB")} songs to sing</p>}<p role="status" className="text-slate-400 empty:hidden">{!list ? note : ""}</p>
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{list?.songs.map((s) => <li key={s.video}><button onClick={() => onPick(s)} aria-label={`${go} ${s.song} by ${s.artist || s.channel}`} className="glass flex h-full w-full min-w-0 items-center gap-4 p-3 text-left hover:border-purple"><img src={thumb(s)} alt="" loading="lazy" className="aspect-video w-28 shrink-0 rounded-xl bg-line object-cover" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /><span className="min-w-0"><Name s={s} /><span className="block text-sm text-slate-400">{s.channel}</span></span></button></li>)}</ul>
    {data && !data.songs.length && <div className="glass p-6"><p className="text-lg font-semibold">No songs called that yet</p><p className="text-slate-300">Find it on YouTube from one of the channels below, then paste its link.</p></div>}
    <details className="glass p-5"><summary className="cursor-pointer text-lg font-semibold">Can’t find your song?</summary><form onSubmit={add} className="mt-4 space-y-3"><p className="text-slate-300">Look for it on YouTube from Zoom Karaoke, Party Tyme Karaoke, KaraFun or Stingray Karaoke, and paste the link here. Then everyone can sing it.</p><div className="flex flex-wrap gap-2"><input required aria-label="YouTube link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" className="min-w-0 flex-1 basis-60 rounded-full bg-line px-5 py-2.5" /><button disabled={busy} className="chip !bg-purple !px-6 font-semibold">Add it</button></div><p className="text-slate-400">Sing King’s videos can’t be added. Sing King only lets them play on YouTube itself.</p></form></details><Say>{say}</Say><Credit /></section>;
}
