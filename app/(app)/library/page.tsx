"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import LiveFeed from "@/components/LiveFeed";
import { oldRecordings, save, type Old } from "@/lib/recordings";
import { db } from "@/lib/supabase";
export default function Library() {
  const [tab, setTab] = useState("My songs"), [me, setMe] = useState(""), [old, setOld] = useState<Old[]>([]);
  useEffect(() => { db?.auth.getSession().then(({ data }) => setMe(data.session?.user.id ?? "")); oldRecordings().then(setOld); }, []);
  const tabs = ["My songs", "Saved", ...(old.length ? ["Old recordings"] : [])];
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6"><div className="flex flex-wrap items-center gap-3"><h1 className="mr-auto text-3xl font-bold">Library</h1><Link href="/studio" className="chip !bg-purple !px-5 !py-2">Make a new song</Link></div>
      <nav aria-label="Library" className="flex gap-2 overflow-x-auto">{tabs.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className={`chip !px-5 !py-2 ${tab === t ? "!bg-purple" : ""}`}>{t}</button>)}</nav>
      {tab === "My songs" && me && <LiveFeed key="mine" by={me} songs compose={false} />}
      {tab === "Saved" && <LiveFeed key="saved" savedOnly />}
      {tab === "Old recordings" && <section className="glass space-y-3 p-5"><p className="text-slate-300">These were made in Musi’s old studio and are only on this computer. Download the ones you want, then open them in Tunio.</p>{old.map((o) => <div key={o.id} className="flex items-center gap-3"><b className="mr-auto min-w-0 truncate">{o.name}</b><button className="chip" onClick={() => save(o)}>Download</button></div>)}</section>}
    </main>
  );
}
