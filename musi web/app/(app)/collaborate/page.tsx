"use client";
import { useState } from "react";
import Link from "next/link";

const people = [["Jordan Lee", "Producer", "Los Angeles", "Beatmaking, Synth"], ["Maya Solis", "Vocalist", "Nashville", "Vocals, Harmony"], ["Kai Nakamura", "Guitarist", "Seattle", "Guitar, Riffs"]];
const card = "rounded-xl border border-line bg-panel p-4";

export default function Collaborate() {
  const [who, setWho] = useState(""), [role, setRole] = useState("All");
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6">
      <h1 className="text-3xl font-bold">Collaborate</h1>
      <section className={card}><h2 className="mb-2 font-semibold">Invite Collaborators</h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); location.href = `mailto:${who.includes("@") ? who : ""}?subject=${encodeURIComponent("Make music with me on Musi")}`; }}>
          <input required className="flex-1 rounded-lg bg-line px-3 py-2" placeholder="Email address or username" value={who} onChange={(e) => setWho(e.target.value)} /><button className="rounded-lg bg-purple px-5 font-semibold">Invite</button></form>
        <p className="mt-1 text-xs text-slate-400">Opens a draft in your email app.</p></section>
      <section className={card}><h2 className="mb-2 font-semibold text-teal">Live Sessions (samples, joining isn’t available yet)</h2>
        {[["Neon Nights", "Hip Hop"], ["Ocean Drive", "Electronic"], ["Midnight Jam", "Rock"]].map(([n, g]) => <div key={n} className="flex justify-between border-t border-line py-2"><span>{n} · {g}</span><span className="text-teal">● Live</span></div>)}</section>
      <section className={card}><div className="mb-3 flex justify-between"><h2 className="font-semibold">Find Musicians</h2>
        <select aria-label="Filter by role" className="rounded bg-line px-2" value={role} onChange={(e) => setRole(e.target.value)}>{["All", "Vocalist", "Producer", "Guitarist"].map((r) => <option key={r}>{r}</option>)}</select></div>
        <div className="grid gap-3 sm:grid-cols-3">{people.filter((p) => role === "All" || p[1] === role).map(([n, r, city, skills]) => (
          <div key={n} className="rounded-lg border border-line p-3"><span className="text-xs text-purple">{r}</span><b className="block">{n}</b><p className="text-slate-400">{city}<br />{skills}</p><Link href={`/profile/${encodeURIComponent(n)}`} className="mt-2 block rounded-lg bg-line py-1 text-center">View profile</Link></div>))}</div></section>
      <section className={card}><h2 className="mb-2 font-semibold">Recent Collaborations (samples)</h2><p>Electric Dreams with Maya Solis</p><p>Lost In Motion with Jordan Lee</p><p>Echo Chamber with Kai Nakamura</p></section>
    </main>
  );
}
