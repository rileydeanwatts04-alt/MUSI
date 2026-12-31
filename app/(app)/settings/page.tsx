"use client";
import { useEffect, useState } from "react";
import ChangePassword from "@/components/ChangePassword";
import { Blocked, DeleteAccount } from "@/components/Safety";
import Link from "next/link";
import { LOOKS, lookOf } from "@/lib/looks";
import { useStudio, type Prefs } from "@/lib/store";

const card = "glass space-y-3 p-4", field = "rounded-lg bg-line px-3 py-2";
const colors = [["Purple", "168 85 247"], ["Pink", "236 72 153"], ["Blue", "59 130 246"], ["Teal", "20 184 166"], ["Orange", "249 115 22"], ["Red", "225 60 70"], ["Green", "34 170 94"], ["Gold", "202 138 4"], ["Grey", "120 124 138"]];

export default function Settings() {
  const s = useStudio();
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]), [note, setNote] = useState("");
  const pref = (p: Partial<Prefs>) => s.set({ prefs: { ...s.prefs, ...p } });
  const list = () => navigator.mediaDevices?.enumerateDevices().then((d) => setMics(d.filter((x) => x.kind === "audioinput" && x.deviceId)));
  useEffect(() => { list(); }, []);
  const allow = async () => {
    try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); await list(); setNote("Microphone allowed."); }
    catch { setNote("Microphone access was blocked."); }
  };
  const backup = () => {
    const { projects, posts, me, prefs } = useStudio.getState();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ projects, posts, me, prefs })], { type: "application/json" }));
    a.download = "musi-backup.json"; a.click(); URL.revokeObjectURL(a.href);
  };
  const restore = async (f: File) => {
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.projects) || !d.projects.every((p: { tracks?: unknown }) => Array.isArray(p.tracks))) throw 0;
      const now = useStudio.getState();
      s.set({ projects: [...d.projects, ...now.projects.filter((p) => !d.projects.some((x: { id: string }) => x.id === p.id))], posts: d.posts ?? now.posts, me: { ...now.me, ...d.me }, prefs: { ...now.prefs, ...d.prefs } });
      setNote("Backup restored.");
    } catch { setNote("That isn’t a Musi backup file."); }
  };
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p aria-live="polite" className="text-teal">{note}</p>
      <section className={card}><h2 className="font-semibold">Appearance</h2>
        <div className="flex flex-wrap gap-2">{colors.map(([n, v]) => <button key={n} aria-pressed={s.prefs.accent === v} onClick={() => pref({ accent: v })} className={`chip ${s.prefs.accent === v ? "ring-2 ring-white" : ""}`}><span className="h-4 w-4 rounded-full" style={{ background: `rgb(${v})` }} />{n}</button>)}</div>
        <p>Background</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{LOOKS.map((l) => { const on = lookOf(s.prefs.bg).name === l.name; return <button key={l.name} aria-pressed={on} onClick={() => pref({ bg: l.bg })} className={`flex h-16 items-end rounded-2xl border p-2 text-left text-xs font-semibold ${on ? "border-white ring-2 ring-white" : "border-white/20"}`} style={{ background: l.bg || "radial-gradient(circle at 80% 0,rgb(var(--accent)/.6),transparent 70%),#0b0911" }}>{l.name}</button>; })}</div></section>
      <section className={card}><h2 className="font-semibold">Studio</h2>
        <label className="flex justify-between">Tempo for new projects<input type="number" key={s.prefs.bpm} defaultValue={s.prefs.bpm} onBlur={(e) => pref({ bpm: Math.min(200, Math.max(60, +e.target.value || 120)) })} className={`${field} w-24`} /></label>
        <label className="flex justify-between">Snap to grid<select value={s.snap} onChange={(e) => s.set({ snap: +e.target.value })} className={field}><option value={0}>Off</option><option value={0.25}>1/16</option><option value={1}>Beat</option><option value={4}>Bar</option></select></label>
        <label className="flex justify-between">Metronome<input type="checkbox" checked={s.metronome} onChange={(e) => s.set({ metronome: e.target.checked })} /></label></section>
      <section className={card}><h2 className="font-semibold">Recording</h2>
        <label className="flex justify-between gap-3">Microphone<select value={s.prefs.mic} onChange={(e) => pref({ mic: e.target.value })} className={`${field} min-w-0`}><option value="">System default</option>{mics.map((m, i) => <option key={m.deviceId} value={m.deviceId}>{m.label || `Microphone ${i + 1}`}</option>)}</select></label>
        <button onClick={allow} className="chip">Allow microphone and list devices</button>
        <label className="flex justify-between">Noise and echo reduction<input type="checkbox" checked={s.prefs.clean} onChange={(e) => pref({ clean: e.target.checked })} /></label></section>
      <section className={card}><h2 className="font-semibold">Account and data</h2>
        <Link href="/profile" className="chip w-fit">Edit profile, photo and pronouns</Link>
        <Link href="/admin" className="chip w-fit">Admin panel</Link>
        <Link href="/update" className="chip w-fit">Check for updates</Link>
        <Link href="/terms" className="chip w-fit">Terms of Service</Link>
        <Link href="/privacy" className="chip w-fit">Privacy policy</Link>
        <Link href="/tutorials" className="chip w-fit">Tutorials</Link>
        <p className="text-xs text-slate-400">Backups hold projects, posts and settings, not recorded audio.</p>
        <div className="flex flex-wrap gap-2"><button onClick={backup} className="chip">Download backup</button>
          <label className="chip cursor-pointer">Restore backup<input type="file" accept=".json" className="sr-only" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} /></label>
          <button className="chip !bg-red-700" onClick={() => { if (confirm("Delete all projects and posts on this device?")) { s.set({ projects: [], posts: [], tracks: [], id: "" }); setNote("Deleted."); } }}>Clear this device</button></div></section>
      <Blocked />
      <ChangePassword />
      <DeleteAccount />
    </main>
  );
}
