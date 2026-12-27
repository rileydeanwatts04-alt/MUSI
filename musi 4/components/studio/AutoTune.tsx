"use client";
import { useState } from "react";
import { applyTune, pause } from "@/lib/engine";
import { KEYS } from "@/lib/autotune";
import { useStudio } from "@/lib/store";

export default function AutoTune() {
  const { tracks, patch } = useStudio();
  const [key, setKey] = useState("C"), [strength, setStrength] = useState(1), [note, setNote] = useState("");
  const audio = tracks.filter((t) => t.kind === "Audio");
  const run = (id: string, on: boolean) => {
    pause(); setNote("Working…");
    setTimeout(() => {
      const tune = on ? { key, strength } : undefined;
      if (applyTune(id, tune)) { patch(id, { tune }); setNote(on ? "Autotune on. Press play." : "Original restored."); }
      else setNote("Record or import audio on this track first.");
    }, 30);
  };
  return (
    <section className="space-y-2"><h2 className="font-semibold">Autotune</h2>
      <label className="flex justify-between">Key (major)<select value={key} onChange={(e) => setKey(e.target.value)} className="rounded bg-line">{KEYS.map((k) => <option key={k}>{k}</option>)}</select></label>
      <label className="block">Strength {Math.round(strength * 100)}%<input type="range" min={0} max={1} step={0.05} value={strength} onChange={(e) => setStrength(+e.target.value)} className="w-full" /></label>
      {audio.map((t) => <div key={t.id} className="flex items-center gap-2"><span className="mr-auto truncate">{t.name}</span><button className="rounded bg-purple px-2 py-1" onClick={() => run(t.id, true)}>Apply</button>{t.tune && <button className="rounded bg-line px-2 py-1" onClick={() => run(t.id, false)}>Off</button>}</div>)}
      {!audio.length && <p className="text-xs text-slate-500">Add an audio track with your voice first.</p>}
      <p aria-live="polite" className="text-xs text-teal">{note}</p>
    </section>
  );
}
