"use client";
import { useState } from "react";
import { exportWav } from "@/lib/engine";
import AutoTune from "./AutoTune";
import { db } from "../Timeline";
import { useStudio } from "@/lib/store";

export default function Mixer() {
  const s = useStudio();
  const [tab, setTab] = useState<"Instruments" | "Effects">("Instruments");
  const [note, setNote] = useState("");
  const save = async () => {
    setNote("Exporting. The song plays through once…");
    try {
      const a = document.createElement("a"); a.href = URL.createObjectURL(await exportWav()); a.download = `${s.name}.wav`; a.click();
      setNote("WAV downloaded.");
    } catch (e) { setNote(e instanceof Error ? e.message : "Export failed."); }
  };
  const fx = [
    ["Reverb", "Musi Room", "#A855F7", 0, 0.8, 0.01, s.reverb, `${Math.round(s.reverb * 100)}%`, "reverb"],
    ["EQ", "Musi Tone", "#22D3EE", 500, 16000, 100, s.tone, `${(s.tone / 1000).toFixed(1)}k`, "tone"],
    ["Delay", "Musi Echo", "#EC4899", 0, 0.8, 0.01, s.delay, `${Math.round(s.delay * 100)}%`, "delay"],
    ["Drive", "Musi Heat", "#EF4444", 0, 1, 0.01, s.drive, `${Math.round(s.drive * 100)}%`, "drive"],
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
      <section className="glass space-y-2 p-3"><h2 className="font-semibold">Customise tracks</h2>
        {s.tracks.map((t) => <div key={t.id} className="space-y-1 border-t border-line pt-2 text-xs">
          <div className="flex items-center gap-2"><input type="color" aria-label={`${t.name} colour`} value={t.color} onChange={(e) => s.patch(t.id, { color: e.target.value, sound: t.sound ?? t.color })} className="h-6 w-8 bg-transparent" /><b className="mr-auto truncate">{t.name}</b>
            {t.kind !== "Audio" && <select aria-label={`${t.name} sound`} value={t.sound ?? t.color} onChange={(e) => s.patch(t.id, { sound: e.target.value })} className="rounded bg-line">{[["Drums", "#A855F7"], ["Bass", "#22D3EE"], ["Lead", "#FB923C"], ["Chords", "#E879F9"], ["Pluck", "#4ADE80"]].map(([n, v]) => <option key={n} value={v}>{n}</option>)}</select>}</div>
          <label className="flex items-center gap-2">L<input type="range" aria-label={`${t.name} pan`} min={-1} max={1} step={0.05} value={t.pan ?? 0} onChange={(e) => s.patch(t.id, { pan: +e.target.value })} className="min-w-0 flex-1" />R</label></div>)}
      </section>
      <section className="glass space-y-2 p-3"><button onClick={save} className="w-full rounded-lg bg-purple py-2 font-semibold">Export WAV</button><p aria-live="polite" className="text-xs">{note}</p></section>
    </aside>
  );
}
