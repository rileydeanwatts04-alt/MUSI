"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Folder, Globe, Music2, Users } from "lucide-react";
import { pause, preview } from "@/lib/engine";

const features = [[Music2, "Studio", "Record, edit and mix in your browser.", "/studio"], [Users, "Collaborate", "Invite people to make music with you.", "/collaborate"], [Globe, "Community", "Share ideas and remix tracks.", "/community"], [Folder, "Library", "Sounds, loops and your projects.", "/library"]] as const;
const quotes = [["Musi changed the way we make music.", "Ava Lin"], ["The workflow is top tier.", "Jonas Reyes"], ["A studio that works the way we do.", "Maya Chen"]];
const cta = "rounded-xl bg-purple px-6 py-3 font-semibold text-white";
const card = "rounded-2xl border border-line bg-panel p-5";

export default function Landing() {
  const [demo, setDemo] = useState(false);
  return (
    <main className="min-h-dvh bg-[#090a10]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4"><b className="flex items-center gap-2 text-xl"><img src="/logo.png" alt="" className="h-10 w-10" />Musi</b>
        <nav className="hidden gap-8 md:flex">{features.slice(1).map(([, n, , h]) => <Link key={n} href={h}>{n}</Link>)}</nav>
        <Link href="/home" className={cta}>Start Creating Free</Link></header>
      <div className="mx-auto max-w-6xl space-y-12 px-6 py-8">
        <section className="bg-cover bg-right py-14 [text-shadow:0_2px_12px_#090a10]" style={{ backgroundImage: "url(/art/hero.jpg)" }}><h1 className="text-5xl font-black md:text-7xl">Make Music.<br />Anywhere. <span className="text-purple">Together.</span></h1>
          <p className="my-5 max-w-lg text-lg text-slate-300">The music studio for creators who write, record and share.</p>
          <div className="flex flex-wrap gap-3"><Link href="/home" className={cta}>Start Creating Free</Link>
            <button className="rounded-xl border border-line px-6 py-3" onClick={() => { if (demo) pause(); else preview("#E879F9", 110); setDemo(!demo); }}>{demo ? "Stop Demo" : "Watch Demo"}</button></div></section>
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map(([Icon, n, d, h]) => <Link key={n} href={h} className={`${card} hover:border-purple`}><Icon className="mb-3 text-teal" /><b>{n}</b><p className="text-slate-400">{d}</p></Link>)}</section>
        <section aria-label="App preview" className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => (
          <motion.div key={i} className={`${card} space-y-2 shadow-2xl shadow-purple/20`} animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 5, delay: i }}>
            {["#A855F7", "#22D3EE", "#FB923C", "#E879F9", "#4ADE80"].map((c, j) => <div key={c} className="h-4 rounded" style={{ background: c, width: `${35 + ((i + j * 3) % 7) * 10}%`, marginLeft: `${(j % 3) * 8}%` }} />)}</motion.div>))}</section>
        <section><h2 className="mb-4 text-2xl font-bold">Built for creators</h2><div className="grid gap-4 md:grid-cols-3">{quotes.map(([q, n]) => <figure key={n} className={card}><blockquote>“{q}”</blockquote><figcaption className="mt-3 text-slate-400">{n} · sample testimonial</figcaption></figure>)}</div></section>
      </div>
    </main>
  );
}
