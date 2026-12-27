"use client";
import { useState } from "react";
import AutoTune from "./AutoTune";
import { db } from "../Timeline";
import { useStudio } from "@/lib/store";

export default function Mixer() {
  const s = useStudio();
  const [tab, setTab] = useState<"Instruments" | "Effects">("Instruments");
  const fx = [
    ["Reverb", "Musi Room", "#A855F7", 0, 0.8, 0.01, s.reverb, `${Math.round(s.reverb * 100)}%`, "reverb"],
    ["EQ", "Musi Tone", "#22D3EE", 500, 16000, 100, s.tone, `${(s.tone / 1000).toFixed(1)}k`, "tone"],
    ["Compressor", "Musi Glue", "#FB923C", 1, 12, 0.5, s.ratio, `${s.ratio}:1`, "ratio"],
  ] as const;
  const strips = [...s.tracks.map((t) => ({ id: t.id, name: t.name, color: t.color, v: t.volume, set: (v: number) => s.patch(t.id, { volume: v }) })), { id: "m", name: "Master", color: "#a5a3b8", v: s.master, set: (v: number) => s.set({ master: v }) }];
  return (
    <aside className="hidden w-80 shrink-0 flex-col gap-3 overflow-y-auto md:flex">
      <section className="glass p-3">
        <div className="mb-3 flex gap-5 border-b border-line">{(["Instruments", "Effects"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`border-b-2 pb-2 ${tab === t ? "border-purple" : "border-transparent text-slate-400"}`}>{t}</button>)}</div>
        {tab === "Instruments" ? <div className="flex gap-3"><div className="h-24 w-24 rounded-lg bg-cover" style={{ backgroundImage: "url(/art/purple.jpg)" }} /><div><b>Musi Wave</b><p className="text-xs text-slate-400">Built-in synth</p><button className="chip mt-3" onClick={() => s.addTrack("Instrument", "Synth Lead")}>Load</button></div></div> : <AutoTune />}
      </section>
      <section className="glass p-3"><h2 className="mb-1 font-semibold">Effects Rack</h2>
        {fx.map(([n, sub, color, min, max, step, value, label, key]) => <div key={n} className="flex items-center gap-2 border-t border-line py-2"><div className="w-24"><b className="text-xs">{n}</b><p className="text-[11px] text-slate-400">{sub}</p></div><input type="range" aria-label={n} min={min} max={max} step={step} value={value} onChange={(e) => s.set({ [key]: +e.target.value })} className="min-w-0 flex-1" style={{ accentColor: color }} /><span className="w-10 text-right text-xs">{label}</span></div>)}
      </section>
      <section className="glass p-3"><h2 className="mb-2 font-semibold">Mixer</h2>
        <div className="flex gap-1 overflow-x-auto">{strips.map((t) => <div key={t.id} className="flex w-10 shrink-0 flex-col items-center gap-1 text-[11px]"><span className="w-full truncate text-center">{t.name}</span><input type="range" aria-label={`${t.name} fader`} min={0} max={1} step={0.01} value={t.v} onChange={(e) => t.set(+e.target.value)} className="h-28" style={{ writingMode: "vertical-lr", direction: "rtl", accentColor: t.color }} /><span>{db(t.v)}</span></div>)}</div>
      </section>
    </aside>
  );
}
