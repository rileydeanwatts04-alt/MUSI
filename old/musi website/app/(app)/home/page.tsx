"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, Plus } from "lucide-react";
import Wave from "@/components/Wave";
import { useStudio } from "@/lib/store";
const people = [["Luna Rae", "Vocalist / Songwriter"], ["DigiKoala", "Producer / Beatmaker"], ["Maya Solis", "Lyricist / Topliner"], ["Bassline Cartel", "Bassist / Sound Designer"]];
const trending = [["New beat drop: “Afterglow”", "Luna Rae"], ["Looking for a vocalist for my neo-soul track", "Maya Solis"], ["Remix challenge: “Neon Dreams”", "Musi Community"]];
const card = "rounded-xl border border-line bg-gradient-to-b from-[#161823] to-[#11121a] transition hover:-translate-y-0.5 hover:border-purple/60";
const grid = "grid gap-3 sm:grid-cols-2 xl:grid-cols-4";
export default function HomePage() {
  const { projects, newProject, me } = useStudio(), router = useRouter();
  const [following, setFollowing] = useState<string[]>([]);
  return (
    <main className="space-y-6 p-6">
      <div><h1 className="text-3xl font-bold">{projects.length ? "Welcome back" : "Welcome to Musi"}{!["", "You", "Alex Rain"].includes(me.name.trim()) && <>, <span className="text-purple">{me.name}</span></>}</h1><p className="text-slate-400">Ready to make something great today?</p></div>
      <button onClick={() => router.push(`/studio/${newProject()}`)} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple to-[#7c3aed] px-10 py-4 shadow-lg shadow-purple/30 text-base font-semibold text-white"><Plus />Create New Project</button>
      <h2 className="text-lg font-semibold">Recent Projects</h2>
      {projects.length ? <div className={grid}>{projects.slice(0, 4).map((p, i) => (
        <Link key={p.id} href={`/studio/${p.id}`} className={`${card} overflow-hidden hover:border-purple`}>
          <div className="flex h-32 items-end bg-cover px-2" style={{ backgroundImage: `url(/art/${["purple", "teal", "pink", "ocean"][i]}.jpg)` }}><Wave color={i % 2 ? "#2DD4BF" : "#C084FC"} seed={i + 1} className="h-7 w-full" /></div>
          <div className="p-3"><b>{p.name}</b><p className="text-xs text-slate-400">{p.tracks.length} tracks</p></div>
        </Link>))}</div> : <p className="text-slate-400">No projects yet. Create your first one.</p>}
      <h2 className="text-lg font-semibold">Suggested Collaborators</h2>
      <div className={grid}>{people.map(([n, role]) => { const on = following.includes(n); return (
        <div key={n} className={`${card} flex gap-3 p-3`}>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-purple to-teal font-bold text-black">{n[0]}</span>
          <div><b>{n}</b><p className="text-xs text-slate-400">{role}</p>
            <button onClick={() => setFollowing(on ? following.filter((x) => x !== n) : [...following, n])} className="mt-2 rounded-full border border-teal px-4 py-1 text-xs text-teal">{on ? "Following" : "Follow"}</button></div>
        </div>); })}</div>
      <h2 className="text-lg font-semibold">Trending in Community</h2>
      <div className="grid gap-3 lg:grid-cols-3">{trending.map(([t, by]) => (
        <Link href="/community" key={t} className={`${card} flex items-center gap-3 p-3`}><span className="rounded-xl bg-gradient-to-br from-purple to-[#5b21b6] p-4 text-white"><Play size={18} /></span><span>{t}<small className="block text-slate-400">by {by}</small></span></Link>))}</div>
    </main>
  );
}
