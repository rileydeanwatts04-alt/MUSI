"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PLACES } from "@/lib/places";
import { db } from "@/lib/supabase";

const tags = ["rileywatts", "indie", "pop", "mentalhealth", "pride", "newmusic", "concert"];
type Gig = { title: string; town: string; starts_at: string };
export default function Home() {
  const [gigs, setGigs] = useState<Gig[]>([]), [list, setList] = useState(tags);
  useEffect(() => { db?.from("app_config").select("value").eq("key", "hashtags").maybeSingle().then(({ data }) => { const t = data?.value.split(",").map((x: string) => x.trim().replace(/^#/, "")).filter(Boolean); if (t?.length) setList(t); }); }, []);
  useEffect(() => {
    if (db) db.from("gigs").select().gte("starts_at", new Date().toISOString()).order("starts_at").limit(3).then(({ data }) => setGigs((data as Gig[]) ?? []));
    else try { setGigs((JSON.parse(localStorage.getItem("musi-gigs") || "[]") as Gig[]).filter((g) => new Date(g.starts_at) > new Date()).slice(0, 3)); } catch {}
  }, []);
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6">
      <section className="glass flex items-center gap-4 bg-gradient-to-r from-purple/40 to-fuchsia-900/30 p-6"><div className="mr-auto space-y-3"><h1 className="text-4xl font-black">Welcome to Musi ✨</h1><p>Made for musicians.</p><Link href="/gigs" className="chip w-fit !bg-purple !px-5 !py-2">Explore Gigs 🎵</Link></div><img src="/mascot/wave.png" alt="" className="mascot hidden h-44 sm:block" /></section>
      <section className="glass p-4"><h2 className="mb-2 text-lg font-semibold">Trending Hashtags</h2><div className="flex flex-wrap gap-2">{list.map((t) => <Link key={t} href={`/community?tag=${t}`} className="chip">#{t}</Link>)}</div></section>
      <section className="glass p-4"><h2 className="mb-2 text-lg font-semibold">Upcoming Gigs</h2>{gigs.length ? gigs.map((g, i) => <p key={i}>{g.title} · {g.town} · {new Date(g.starts_at).toLocaleDateString()}</p>) : <p className="text-slate-400">No gigs listed yet.</p>}<Link href="/gigs" className="text-purple underline">Find gigs near you</Link></section>
      <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Discover Gigs Near You</h2>
        <Link href="/gigs" aria-label="Open the gig map" className="relative block aspect-[5/2]"><img src="/art/world.svg" alt="World map" className="h-full w-full" />
          {gigs.map((g, i) => { const p = PLACES[g.town.trim().toLowerCase()]; return p && <span key={i} title={g.title} className="absolute -translate-x-1/2 -translate-y-full text-2xl" style={{ left: `${((p[1] + 180) / 360) * 100}%`, top: `${((84 - p[0]) / 144) * 100}%` }}>📍</span>; })}</Link></section>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="glass space-y-2 p-4"><h2 className="font-semibold">Not finding what you’re looking for?</h2><p>Explore even more live music events on Ticketmaster.</p><a className="chip w-fit !bg-purple" href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer">Ticketmaster</a></section>
        <section className="glass space-y-2 p-4"><h2 className="font-semibold">Musi on TikTok</h2><p>@musiformusicians</p><a className="chip w-fit !bg-purple" href="https://www.tiktok.com/@musiformusicians" target="_blank" rel="noopener noreferrer">Follow us</a></section>
      </div>
    </main>
  );
}
