"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Tray from "@/components/stories/Tray";
import Today from "@/components/play/Today";
import Now from "@/components/events/Now";
import { PLACES } from "@/lib/places";
import { recapYear } from "@/lib/recap";
import Weather from "@/components/Weather";
import Avatar from "@/components/Avatar";
import { useStudio } from "@/lib/store";
import { db } from "@/lib/supabase";

const tags = ["rileywatts", "indie", "pop", "mentalhealth", "pride", "newmusic", "concert"];
type Post = { id: string; author: string; body: string; profiles: { name: string; avatar: string } | null };
type Gig = { title: string; town: string; starts_at: string };
export default function Home() {
  const [gigs, setGigs] = useState<Gig[]>([]), [list, setList] = useState(tags);
  useEffect(() => { db?.from("app_config").select("value").eq("key", "hashtags").maybeSingle().then(({ data }) => { const t = data?.value.split(",").map((x: string) => x.trim().replace(/^#/, "")).filter(Boolean); if (t?.length) setList(t); }); }, []);
  const [hello, setHello] = useState("Hey"); useEffect(() => { const h = new Date().getHours(); setHello(h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"); }, []);
  const me = useStudio((s) => s.me), [posts, setPosts] = useState<Post[]>([]);
  useEffect(() => { db?.from("posts").select("id,author,body,profiles!posts_author_fkey(name,avatar)").eq("removed", false).order("created_at", { ascending: false }).limit(3).then(({ data }) => setPosts((data ?? []) as unknown as Post[])); }, []);
  useEffect(() => {
    if (db) db.from("gigs").select().gte("starts_at", new Date().toISOString()).order("starts_at").limit(3).then(({ data }) => setGigs((data as Gig[]) ?? []));
    else try { setGigs((JSON.parse(localStorage.getItem("musi-gigs") || "[]") as Gig[]).filter((g) => new Date(g.starts_at) > new Date()).slice(0, 3)); } catch {}
  }, []);
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <Tray />
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#7c3aed] via-[#5b21b6] to-[#2e1065] p-6 sm:rounded-[32px] sm:p-9">
        <div className="relative z-10 max-w-md space-y-4 md:max-xl:max-w-sm"><h1 className="break-words text-3xl font-extrabold text-white sm:text-5xl">{["", "You", "New member"].includes(me.name) ? "Welcome to Musi" : `${hello}, ${me.name}`}</h1><p className="text-base text-white/85 sm:text-lg">Share a song, find people to make music with, or see who’s playing near you.</p>
          <div className="flex flex-wrap gap-2 sm:gap-3"><Link href="/community" className="rounded-full bg-white px-5 py-2.5 sm:px-6 sm:py-3 font-semibold text-[#4c1d95]">Share something</Link><Link href="/studio" className="rounded-full bg-white/15 px-5 py-2.5 font-semibold text-white sm:px-6 sm:py-3">Make a song</Link><Link href="/live" className="rounded-full bg-white/15 px-5 py-2.5 font-semibold text-white sm:px-6 sm:py-3">Watch live</Link></div></div>
        <img src="/mascot/sing.svg" alt="" className="mascot absolute -bottom-4 right-8 hidden h-36 md:block lg:h-44 xl:h-64" />
      </section>
      <Now />
      <Today />
      {recapYear() && <Link href="/recap" className="flex items-center gap-4 rounded-[28px] bg-gradient-to-r from-[#be185d] to-[#7c3aed] p-5"><span className="text-4xl font-extrabold [font-family:'Outfit_Variable']">{recapYear()}</span><span className="mr-auto"><b className="block text-lg">Your Musi Recap is here</b><span className="text-white/80">See your year in music</span></span><span className="rounded-full bg-white px-5 py-2 font-semibold text-[#4c1d95]">Watch</span></Link>}
      <Weather />
      <section className="glass p-6"><h2 className="mb-3 text-xl font-semibold">Trending Hashtags</h2><div className="flex flex-wrap gap-2">{list.map((t) => <Link key={t} href={`/community?tag=${t}`} className="chip">#{t}</Link>)}</div></section>
      <div className="grid items-start gap-5 lg:grid-cols-2">
      {!!posts.length && <section className="glass min-w-0 space-y-4 p-6"><div className="flex justify-between"><h2 className="text-xl font-semibold">Latest from the community</h2><Link href="/community" className="text-purple underline">See all</Link></div>{posts.map((p) => <Link key={p.id} href="/community" className="flex items-center gap-3"><Avatar src={p.profiles?.avatar || undefined} name={p.profiles?.name ?? "Member"} /><p className="min-w-0 truncate"><b className="mr-2">{p.profiles?.name}</b>{p.body}</p></Link>)}</section>}
      <section className="glass p-6"><h2 className="mb-3 text-xl font-semibold">Upcoming Gigs</h2>{gigs.length ? gigs.map((g, i) => <p key={i}>{g.title} · {g.town} · {new Date(g.starts_at).toLocaleDateString()}</p>) : <p className="text-slate-400">No gigs listed yet.</p>}<Link href="/gigs" className="text-purple underline">Find gigs near you</Link></section>
      </div>
      <section className="glass space-y-3 p-6"><h2 className="text-xl font-semibold">Discover Gigs Near You</h2>
        <Link href="/gigs" aria-label="Open the gig map" className="relative block aspect-[5/2]"><img src="/art/world.svg" alt="World map" className="h-full w-full" />
          {gigs.map((g, i) => { const p = PLACES[g.town.trim().toLowerCase()]; return p && <span key={i} title={g.title} className="absolute -translate-x-1/2 -translate-y-full text-2xl" style={{ left: `${((p[1] + 180) / 360) * 100}%`, top: `${((84 - p[0]) / 144) * 100}%` }}>📍</span>; })}</Link></section>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="glass space-y-3 p-6"><h2 className="font-semibold">Not finding what you’re looking for?</h2><p>Explore even more live music events on Ticketmaster.</p><a className="chip w-fit !bg-purple" href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer">Ticketmaster</a></section>
        <section className="glass space-y-3 p-6"><h2 className="font-semibold">Musi on TikTok</h2><p>@musiformusicians</p><a className="chip w-fit !bg-purple" href="https://www.tiktok.com/@musiformusicians" target="_blank" rel="noopener noreferrer">Follow us</a></section>
      </div>
    </main>
  );
}
