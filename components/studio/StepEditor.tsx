"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { tap } from "@/lib/engine";
import { DRUMS, INSTS, KEYS, pitch, type Inst, type Note } from "@/lib/music";
import { useStudio } from "@/lib/store";

// Click a square to add or remove a note. Rows only offer notes that are in the song's key.
export default function StepEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStudio(), t = s.tracks.find((x) => x.id === id), [bar, setBar] = useState(0), [up, setUp] = useState(0);
  if (!t?.pattern) return null;
  const p = t.pattern, kit = p.inst === "kit", m = s.music ?? { genre: "", root: 0, minor: true }, bars = Math.ceil(p.len / 16), base = (p.part === "bass" ? 2 : p.part === "chords" ? 4 : 5) + up;
  const rows: [number, string][] = kit ? DRUMS : Array.from({ length: 11 }, (_, i) => { const n = pitch(m, 10 - i, base); return [n, `${KEYS[n % 12]}${Math.floor(n / 12) - 1}`]; });
  const at = (step: number, n: number) => p.notes.filter((x) => Math.floor(x.s) === step && x.p === n), save = (notes: Note[]) => { s.commit(); s.patch(t.id, { pattern: { ...p, notes } }); };
  const flip = (step: number, n: number) => { const had = at(step, n); if (had.length) save(p.notes.filter((x) => !had.includes(x))); else { save([...p.notes, { s: step, l: kit ? 1 : 2, p: n, v: 0.7 }].sort((a, b) => a.s - b.s)); if (!s.playing) tap(p.inst, n); } };
  const inside = t.regions.find((r) => s.position >= r.start && s.position < r.start + r.length), now = s.playing && inside ? Math.floor((((s.position - inside.start) + (inside.offset ?? 0)) * 4) % p.len) : -1, hidden = p.notes.filter((n) => Math.floor(n.s / 16) === bar && !rows.some((r) => r[0] === n.p)).length;
  return (
    <section aria-label={`Notes for ${t.name}`} className="shrink-0 border-t border-line bg-[#120e1c] p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs"><b className="text-sm" style={{ color: t.color }}>{t.name}</b>
        {!kit && p.inst !== "riser" && <select aria-label="Sound" value={p.inst} onChange={(e) => s.patch(t.id, { pattern: { ...p, inst: e.target.value as Inst } })} className="rounded bg-line px-2">{Object.entries(INSTS).filter(([k]) => k !== "kit" && k !== "riser").map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}
        {bars > 1 && Array.from({ length: bars }, (_, i) => <button key={i} aria-pressed={bar === i} onClick={() => setBar(i)} className={`chip !px-3 !py-1 ${bar === i ? "!bg-purple" : ""}`}>Bar {i + 1}</button>)}
        {bars > 1 && <button className="chip !py-1" onClick={() => save([...p.notes.filter((n) => Math.floor(n.s / 16) === bar)].flatMap((n) => Array.from({ length: bars }, (_, i) => ({ ...n, s: (n.s % 16) + i * 16 }))).sort((a, b) => a.s - b.s))}>Copy to all bars</button>}
        {!kit && p.part !== "fx" && <><button className="chip !py-1" onClick={() => setUp(Math.min(2, up + 1))}>Higher rows</button><button className="chip !py-1" onClick={() => setUp(Math.max(-2, up - 1))}>Lower rows</button></>}
        <label className="flex items-center gap-1">Swing<input type="range" min={0} max={0.5} step={0.02} value={p.swing} onChange={(e) => s.patch(t.id, { pattern: { ...p, swing: +e.target.value } })} className="w-20" /></label>
        {!!hidden && <span className="text-slate-400">{hidden} more {hidden === 1 ? "note is" : "notes are"} in other rows</span>}
        <button aria-label="Close note editor" className="ml-auto p-1" onClick={onClose}><X size={18} /></button></div>
      {p.part === "fx" ? <p className="text-slate-400">A riser has no notes to edit. Move or stretch its clip on the timeline.</p> : <div className="overflow-x-auto"><div className="grid min-w-[560px] gap-[3px]" style={{ gridTemplateColumns: "64px repeat(16,minmax(0,1fr))" }}>{rows.map(([n, name]) => [<span key={n} className="self-center truncate text-[11px] text-slate-400">{name}</span>, ...Array.from({ length: 16 }, (_, i) => { const step = bar * 16 + i, on = at(step, n), v = on.length ? Math.max(...on.map((x) => x.v)) : 0; return <button key={`${n}-${i}`} aria-pressed={!!on.length} aria-label={`${name}, step ${i + 1}`} onClick={() => flip(step, n)} className={`h-4 rounded-[4px] ${now === step ? "ring-1 ring-white" : ""}`} style={{ background: on.length ? t.color : i % 8 < 4 ? "#2a2438" : "#211b2e", opacity: on.length ? 0.45 + v * 0.55 : 1 }} />; })])}</div></div>}
    </section>
  );
}
