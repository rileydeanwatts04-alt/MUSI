"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Plus, Square, Upload } from "lucide-react";
import Wave from "@/components/Wave";
import Projects from "@/components/Projects";
import { addRecording, pause, preview, restore } from "@/lib/engine";
import { useStudio, type Kind } from "@/lib/store";

const tabs = ["Projects", "Sounds", "Loops", "Instruments", "Samples"] as const;
type Item = { tab: string; name: string; genre: string; key: string; bpm: number; color: string; kind: Kind };
const items: Item[] = ([
  ["Sounds", "Neon Nights", "Electronic", "C#", 124, "#A855F7", "Loop"], ["Sounds", "Midnight Drive", "Ambient", "A", 100, "#4ADE80", "Loop"],
  ["Sounds", "Raw Drums Vol. 1", "Hip Hop", "D#", 130, "#A855F7", "Loop"], ["Loops", "Stellar Sequences", "Electronic", "C#", 128, "#FB923C", "Loop"],
  ["Loops", "Boom Bap Blips", "Hip Hop", "D", 90, "#22D3EE", "Loop"], ["Instruments", "Glass Keys", "Pop", "C", 110, "#E879F9", "Instrument"],
  ["Instruments", "Analog Bass", "Electronic", "F#", 120, "#22D3EE", "Instrument"],
] as const).map(([tab, name, genre, key, bpm, color, kind]) => ({ tab, name, genre, key, bpm, color, kind }));
const field = "w-full rounded-lg bg-line px-3 py-2";

export default function Library() {
  const s = useStudio(), router = useRouter();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Projects");
  const [q, setQ] = useState(""), [genre, setGenre] = useState(""), [key, setKey] = useState(""), [max, setMax] = useState(180), [error, setError] = useState("");
  useEffect(() => pause, []);
  const upload = async (f: File) => {
    const id = crypto.randomUUID();
    try { await addRecording(id, f); s.set({ uploads: [{ id, name: f.name }, ...useStudio.getState().uploads] }); setTab("Samples"); setError(""); }
    catch { setError("That file couldn’t be read or saved."); }
  };
  const use = async (name: string, bpm: number, t: Parameters<typeof s.startFrom>[2]) => {
    if (t.id) await restore([t.id]);
    router.push(`/studio?id=${s.startFrom(name, bpm, t)}`);
  };
  const match = (n: string) => n.toLowerCase().includes(q.toLowerCase());
  const found = items.filter((i) => i.tab === tab && match(i.name) && (!genre || i.genre === genre) && (!key || i.key === key) && i.bpm <= max);
  const mine = tab === "Sounds" || tab === "Samples" ? s.uploads.filter((u) => match(u.name)) : [];
  return (
    <main className="space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-3"><h1 className="mr-auto text-3xl font-bold">Library</h1>
        <input className="rounded-lg bg-panel px-3 py-2" placeholder="Search library" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-purple px-4 py-2 font-semibold"><Upload size={16} />Upload<input type="file" accept="audio/*" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
      </div>
      {error && <p role="alert" className="text-red-400">{error}</p>}
      <div className="flex gap-6 overflow-x-auto border-b border-line">{tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={`border-b-2 pb-2 ${tab === t ? "border-purple text-white" : "border-transparent text-slate-400"}`}>{t}</button>)}</div>
      {tab === "Projects" ? <div className="space-y-2"><Projects filter={q} /></div> : (
        <div className="flex flex-col gap-4 md:flex-row">
          <aside className="space-y-3 rounded-xl border border-line bg-panel p-4 md:w-52 md:self-start">
            <label className="block">Genre<select className={field} value={genre} onChange={(e) => setGenre(e.target.value)}><option value="">All genres</option>{["Electronic", "Hip Hop", "Ambient", "Pop"].map((g) => <option key={g}>{g}</option>)}</select></label>
            <label className="block">Key<select className={field} value={key} onChange={(e) => setKey(e.target.value)}><option value="">All keys</option>{["C", "C#", "D", "D#", "F#", "A"].map((k) => <option key={k}>{k}</option>)}</select></label>
            <label className="block">Up to {max} BPM<input type="range" min={60} max={180} value={max} onChange={(e) => setMax(+e.target.value)} className="w-full" /></label>
          </aside>
          <div className="grid flex-1 content-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {found.map((i) => <div key={i.name} className="overflow-hidden rounded-xl border border-line bg-panel">
              <div className="flex h-36 items-center bg-cover px-3" style={{ backgroundImage: `url(/art/${({ "#A855F7": "purple", "#4ADE80": "teal", "#FB923C": "red", "#22D3EE": "ocean" } as Record<string, string>)[i.color] ?? "pink"}.jpg)` }}><Wave color="#ffffffcc" seed={i.bpm % 7 + 1} className="h-12 w-full" /></div>
              <div className="space-y-2 p-3"><b>{i.name}</b><p className="text-xs text-slate-400">{i.bpm} BPM · {i.key} · {i.genre}</p>
                <div className="flex gap-2"><button aria-label={`Play ${i.name}`} onClick={() => preview(i.color, i.bpm)} className="rounded-full bg-purple p-2"><Play size={14} /></button>
                  <button aria-label="Stop" onClick={pause} className="rounded-full bg-line p-2"><Square size={14} /></button>
                  <button onClick={() => use(i.name, i.bpm, { name: i.name, kind: i.kind, color: i.color })} className="ml-auto flex items-center gap-1 text-teal"><Plus size={14} />New project</button></div></div>
            </div>)}
            {mine.map((u) => <div key={u.id} className="space-y-2 rounded-xl border border-line bg-panel p-3"><b className="block truncate">{u.name}</b><button className="text-teal" onClick={() => use(u.name, 120, { id: u.id, name: u.name, kind: "Audio", color: "#4ADE80" })}>Use in new project</button></div>)}
            {!found.length && !mine.length && <p className="text-slate-400">Nothing here yet.</p>}
          </div>
        </div>
      )}
    </main>
  );
}
