"use client";
import { useState } from "react";
import { MailSwitch } from "@/components/Back";
import { SoundSettings } from "@/components/Sfx";
import { AlertSettings } from "@/components/Alerts";
import { AllowSettings } from "@/components/Allow";
import ChangePassword from "@/components/ChangePassword";
import { Blocked, DeleteAccount } from "@/components/Safety";
import Link from "next/link";
import Verify from "@/components/Verify";
import AdminTools from "@/components/AdminTools";
import { Accessibility } from "lucide-react";
import { LOOKS, lookOf } from "@/lib/looks";
import { useStudio, type Prefs } from "@/lib/store";

const card = "glass space-y-3 p-4", field = "rounded-lg bg-line px-3 py-2";
const colors = [["Purple", "168 85 247"], ["Pink", "236 72 153"], ["Blue", "59 130 246"], ["Teal", "20 184 166"], ["Orange", "249 115 22"], ["Red", "225 60 70"], ["Green", "34 170 94"], ["Gold", "202 138 4"], ["Grey", "120 124 138"]];

export default function Settings() {
  const s = useStudio();
  const [note, setNote] = useState("");
  const pref = (p: Partial<Prefs>) => s.set({ prefs: { ...s.prefs, ...p } });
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
    <main className="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p aria-live="polite" className="text-teal empty:hidden">{note}</p>
      <AdminTools />
      <section className={card}><h2 className="font-semibold">Appearance</h2>
        <div className="flex flex-wrap gap-2">{colors.map(([n, v]) => <button key={n} aria-pressed={s.prefs.accent === v} onClick={() => pref({ accent: v })} className={`chip ${s.prefs.accent === v ? "ring-2 ring-white" : ""}`}><span className="h-4 w-4 rounded-full" style={{ background: `rgb(${v})` }} />{n}</button>)}</div>
        <p>Background</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{LOOKS.map((l) => { const on = lookOf(s.prefs.bg).name === l.name; return <button key={l.name} aria-pressed={on} onClick={() => pref({ bg: l.bg })} className={`flex h-16 items-end rounded-2xl border p-2 text-left text-xs font-semibold ${on ? "border-white ring-2 ring-white" : "border-white/20"}`} style={{ background: l.bg || "radial-gradient(circle at 80% 0,rgb(var(--accent)/.6),transparent 70%),#0b0911" }}>{l.name}</button>; })}</div></section>
      <Link href="/accessibility" className="glass flex items-center gap-4 p-4 hover:border-purple"><Accessibility size={30} className="shrink-0 text-purple" /><span><b className="block text-lg">Accessibility</b><span className="text-slate-300">Dyslexia font, bigger text, read aloud, high contrast and more</span></span></Link>
      <AlertSettings />
      <AllowSettings />
      <SoundSettings />
      <Verify />
      <section className={card}><h2 className="font-semibold">Emails</h2><MailSwitch /></section>
      <section className={card}><h2 className="font-semibold">Account and data</h2>
        <Link href="/profile" className="chip w-fit">Edit profile, photo and pronouns</Link>
        <Link href="/update" className="chip w-fit">Check for updates</Link>
        <Link href="/terms" className="chip w-fit">Terms of Service</Link>
        <Link href="/privacy" className="chip w-fit">Privacy policy</Link>
        <Link href="/tutorials" className="chip w-fit">Tutorials</Link>
        <p className="text-xs text-slate-400">Backups hold your settings and any projects from the old studio. Old recordings are in your Library.</p>
        <div className="flex flex-wrap gap-2"><button onClick={backup} className="chip">Download backup</button>
          <label className="chip cursor-pointer">Restore backup<input type="file" accept=".json" className="sr-only" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} /></label>
          <button className="chip !bg-red-700" onClick={() => { if (confirm("Delete all projects and posts on this device?")) { s.set({ projects: [], posts: [] }); setNote("Deleted."); } }}>Clear this device</button></div></section>
      <Blocked />
      <ChangePassword />
      <DeleteAccount />
    </main>
  );
}
