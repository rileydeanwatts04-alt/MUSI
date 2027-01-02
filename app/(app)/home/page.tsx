"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Gamepad2, Globe2, MapPin, MessagesSquare, MicVocal, Radio, UsersRound } from "lucide-react";
import Tray from "@/components/stories/Tray";
import Today from "@/components/play/Today";
import Now from "@/components/events/Now";
import LiveFeed from "@/components/LiveFeed";
import Shelf, { Head } from "@/components/home/Shelf";
import ArtistCards from "@/components/home/ArtistCards";
import GigCard, { type GigLite } from "@/components/home/GigCard";
import Crown from "@/components/sig/Crown";
import type { WeekData } from "@/components/discover/Week";
import { recapYear } from "@/lib/recap";
import { iphone } from "@/lib/phone";
import { useCall } from "@/lib/explore";
import { usePremium } from "@/lib/premium";
import Weather from "@/components/Weather";
import { useStudio } from "@/lib/store";
import { db } from "@/lib/supabase";

const tags = ["rileywatts", "indie", "pop", "mentalhealth", "pride", "newmusic", "concert"];
const GO = [["/community", "Community", UsersRound], ["/groups", "Groups", MessagesSquare], ["/live", "Live", Radio], ["/sing", "SING", MicVocal], ["/vision", "musiVISION", Globe2], ["/play", "Play", Gamepad2], ["/map", "Map", MapPin]] as const;
export default function Home() {
  const { data: week } = useCall<WeekData>("my_week"), me = useStudio((s) => s.me), { ready, tier, ultra } = usePremium();
  const [gigs, setGigs] = useState<GigLite[]>([]), [list, setList] = useState(tags), [apple, setApple] = useState(true); useEffect(() => setApple(iphone()), []);
  useEffect(() => { db?.from("app_config").select("value").eq("key", "hashtags").maybeSingle().then(({ data }) => { const t = data?.value.split(",").map((x: string) => x.trim().replace(/^#/, "")).filter(Boolean); if (t?.length) setList(t); }); }, []);
  const [h, setH] = useState(12); useEffect(() => setH(new Date().getHours()), []); const hello = h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening", name = ["", "You", "New member"].includes(me.name) ? "" : me.name;
  useEffect(() => { db?.from("gigs").select("id,title,town,venue,starts_at,poster,price").eq("status", "approved").gte("starts_at", new Date().toISOString()).order("starts_at").limit(4).then(({ data }) => setGigs((data as GigLite[]) ?? [])); }, []);
  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6"><div className="grid gap-x-10 gap-y-7 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-7">
        <header><h1 className="break-words">{name ? `${hello}, ${name}!` : "Welcome to Musi!"} <span aria-hidden>💜</span></h1><p className="text-lg text-slate-300">Discover. Listen. Connect.</p></header>
        {ready && !ultra && !apple && <Link href={tier ? "/ultra" : "/premium"} className="flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-[#3b1380] via-[#22094f] to-[#43128c] p-4 ring-1 ring-[#5b2bb0] sm:gap-5 sm:px-6"><Crown tone="pink" className="h-12 w-14 shrink-0 sm:h-14 sm:w-16" /><span className="min-w-0 flex-1"><b className="block text-base leading-tight sm:text-lg">{tier ? "Go further with musi ULTRA" : "Get more from Musi with musi+"}</b><span className="mt-0.5 block text-sm leading-snug text-slate-300">{tier ? "Plan releases, run campaigns and keep every demo in one place." : "Profile themes, stickers and your own look."}</span></span><span className="shrink-0 rounded-xl bg-purple px-4 py-2.5 font-semibold text-white">Upgrade</span></Link>}
        {!!week && <Shelf songs={week.songs} title="Trending on Musi" />}
        <nav aria-label="Jump to" className="snap !gap-2.5">{GO.map(([to, n, Icon]) => <Link key={to} href={to} className="press flex w-[5.6rem] flex-col items-center gap-2 rounded-2xl bg-[#130c20] px-2 py-3.5 text-center text-[13px] font-semibold ring-1 ring-[#2a1d45] sm:w-28"><Icon size={24} className="text-purple" />{n}</Link>)}</nav>
        <Tray />
        <section className="space-y-3"><Head title="For you" href="/community" /><LiveFeed forYou compose={false} max={5} /></section>
        {!!week?.artists.length && <section className="space-y-3"><Head title="Artists you might love" href="/discover" /><ArtistCards list={week.artists} /></section>}
        <Now />
      </div>
      <div className="min-w-0 space-y-7 lg:pt-20">
        <section className="space-y-3"><Head title="Gigs coming up" href="/gigs" />{gigs.length ? <ul className="space-y-3">{gigs.slice(0, 3).map((g) => <li key={g.id}><GigCard g={g} small /></li>)}</ul> : <p className="glass p-5 text-slate-300">No gigs listed yet. <Link href="/gigs" className="font-semibold text-purple underline">List yours</Link></p>}</section>
        <Today />
        <Weather />
        <section className="space-y-3"><Head title="What people are tagging" /><p className="flex flex-wrap gap-2">{list.map((t) => <Link key={t} href={`/community?tag=${t}`} className="chip">#{t}</Link>)}</p></section>
        <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-400">{recapYear() && <Link href="/recap" className="underline">Your {recapYear()} recap</Link>}<a className="underline" href="https://www.tiktok.com/@musiformusicians" target="_blank" rel="noopener noreferrer">Musi on TikTok</a><a className="underline" href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer">More gigs on Ticketmaster</a></p>
      </div></div></main>
  );
}
