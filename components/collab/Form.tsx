"use client";
import { useState } from "react";
import { PRIVACY, ROLES, type Collab } from "./Card";
import { KEYS, PRESETS } from "@/lib/music";
export type Draft = Pick<Collab, "title" | "about" | "genre" | "bpm" | "music_key" | "roles" | "progress" | "stage" | "goal" | "goal_date" | "privacy">;
const field = "w-full rounded-xl bg-line px-3 py-2";
export default function Form({ start, onSave, onCancel, label }: { start: Partial<Draft>; onSave: (d: Draft) => Promise<string | void>; onCancel: () => void; label: string }) {
  const [d, setD] = useState<Draft>({ title: "", about: "", genre: "", bpm: 120, music_key: "", roles: [], progress: 0, stage: "", goal: "", goal_date: null, privacy: "request", ...start }), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const set = (p: Partial<Draft>) => setD((o) => ({ ...o, ...p }));
  return (
    <form className="glass space-y-4 p-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const bad = await onSave({ ...d, title: d.title.trim(), about: d.about.trim(), goal_date: d.goal_date || null }); setBusy(false); setNote(bad ?? ""); }}>
      <label className="block">Name<input required minLength={2} maxLength={80} value={d.title} onChange={(e) => set({ title: e.target.value })} className={field} /></label>
      <label className="block">What are you making?<textarea rows={2} maxLength={1000} placeholder="e.g. Late night R&B with a big chorus. Drums and bass are done." value={d.about} onChange={(e) => set({ about: e.target.value })} className={field} /></label>
      <fieldset><legend className="mb-1">Who do you need?</legend><div className="flex flex-wrap gap-2">{ROLES.map((r) => <button key={r} type="button" aria-pressed={d.roles.includes(r)} onClick={() => set({ roles: d.roles.includes(r) ? d.roles.filter((x) => x !== r) : [...d.roles, r].slice(0, 8) })} className={`chip ${d.roles.includes(r) ? "!bg-purple" : ""}`}>{r}</button>)}</div></fieldset>
      <div className="grid gap-3 sm:grid-cols-3"><label>Genre<select value={d.genre} onChange={(e) => set({ genre: e.target.value })} className={field}><option value="">Any</option>{PRESETS.map((p) => <option key={p.genre}>{p.genre}</option>)}</select></label><label>BPM<input type="number" required min={40} max={240} value={d.bpm || ""} onChange={(e) => set({ bpm: +e.target.value })} className={field} /></label><label>Key<select value={d.music_key} onChange={(e) => set({ music_key: e.target.value })} className={field}><option value="">Not sure</option>{["minor", "major"].flatMap((q) => KEYS.map((k) => <option key={k + q}>{k} {q}</option>))}</select></label></div>
      <div className="grid gap-3 sm:grid-cols-2"><label>How far along? {d.progress}%<input type="range" min={0} max={100} step={5} value={d.progress} onChange={(e) => set({ progress: +e.target.value })} className="w-full" /></label><label>What’s done so far<input maxLength={100} placeholder="Drums and bass done" value={d.stage} onChange={(e) => set({ stage: e.target.value })} className={field} /></label>
        <label>Goal<input maxLength={100} placeholder="Vocals this week" value={d.goal} onChange={(e) => set({ goal: e.target.value })} className={field} /></label><label>Aim to finish by<input type="date" value={d.goal_date ?? ""} onChange={(e) => set({ goal_date: e.target.value })} className={field} /></label></div>
      <fieldset className="grid gap-2 sm:grid-cols-3"><legend className="mb-1">Who can see it?</legend>{(Object.keys(PRIVACY) as (keyof typeof PRIVACY)[]).map((k) => <label key={k} className={`cursor-pointer rounded-2xl border p-3 ${d.privacy === k ? "border-purple bg-purple/20" : "border-white/10"}`}><input type="radio" name="privacy" className="sr-only" checked={d.privacy === k} onChange={() => set({ privacy: k })} /><b>{PRIVACY[k][0]}</b><span className="block text-xs text-slate-400">{PRIVACY[k][2]}</span></label>)}</fieldset>
      <div className="flex gap-2"><button disabled={busy} className="rounded-full bg-purple px-6 py-2 font-semibold disabled:opacity-50">{busy ? "Saving…" : label}</button><button type="button" className="chip !px-5" onClick={onCancel}>Cancel</button></div><p role="alert" className="text-purple empty:hidden">{note}</p>
    </form>
  );
}
