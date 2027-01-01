"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dices, Search } from "lucide-react";
import Bones from "@/components/Bones";
import Avatar from "@/components/Avatar";
import Shelf, { Head } from "@/components/home/Shelf";
import ArtistCards, { FollowButton } from "@/components/home/ArtistCards";
import { Score } from "@/components/sig/Score";
import Songs from "./Songs";
import { plural } from "@/components/fans/Bits";
import type { WeekData } from "./Week";
import { GENRES } from "@/lib/genres";
import { useCall, type Artist, type Song } from "@/lib/explore";
const VIEWS = ["For you", "Trending", "Artists", "Genres", "Explore"] as const;
type Scouted = Artist & { songs: number };
const Faces = ({ list }: { list: Artist[] }) => <ul className="snap">{list.map((a) => <li key={a.id} className="w-20 text-center"><Link href={`/user?id=${a.id}`} className="block"><span className="mx-auto block w-fit rounded-full ring-2 ring-purple ring-offset-4 ring-offset-[#07050c]"><Avatar src={a.avatar || undefined} name={a.name} className="h-[4.5rem] w-[4.5rem] text-2xl" /></span><span className="mt-3 block truncate text-sm font-semibold">{a.name}</span></Link></li>)}</ul>;
const Tile = ({ g, go }: { g: string; go: (g: string) => void }) => <button onClick={() => go(g)} className="press relative aspect-square overflow-hidden rounded-2xl text-left ring-1 ring-white/10"><Score id={`genre-${g}`} className="absolute inset-0 h-full w-full" /><span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" /><b className="absolute inset-x-3 bottom-2.5 break-words leading-tight">{g}</b></button>;
// The front of Discover: what's for you, what's moving, and every room behind it.
export default function Front({ rooms, today, surprise }: { rooms: React.ReactNode; today: React.ReactNode; surprise: () => void }) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("For you"), [q, setQ] = useState(""), [genre, setGenre] = useState(""), router = useRouter(), pick = (g: string) => { setGenre(g); setView("Genres"); document.getElementById("content")?.scrollTo(0, 0); };
  const { data: week, note } = useCall<WeekData>("my_week"), { data: rising } = useCall<(Artist & { new_followers: number })[]>("radar"), { data: top } = useCall<Song[]>("charts", { days: 7, fresh: false }), { data: all } = useCall<Scouted[]>("scout", { genre: "", tag: "", town: "" }), { data: inGenre, note: gn } = useCall<Scouted[]>("scout", { genre, tag: "", town: "" });
  useEffect(() => { const v = new URLSearchParams(location.search).get("view"); const f = VIEWS.find((x) => x.toLowerCase().replace(" ", "-") === v); if (f) setView(f); }, []);
  const faces = rising?.length ? rising : all ?? [], row = (a: Artist, sub: string) => <li key={a.id} className="flex items-center gap-3 border-b border-line py-3"><Link href={`/user?id=${a.id}`} className="flex min-w-0 flex-1 items-center gap-3"><Avatar src={a.avatar || undefined} name={a.name} className="h-12 w-12" /><span className="min-w-0"><b className="block truncate">{a.name}</b><span className="block truncate text-sm text-slate-400">{sub}</span></span></Link><FollowButton a={a} /></li>;
  return <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6"><div className="flex items-center gap-2"><h1 className="mr-auto">Discover</h1><button onClick={surprise} className="chip !px-4 !py-2"><Dices size={17} />Surprise me</button></div>
    <form role="search" className="line-in md:max-w-xl" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}><Search size={18} className="shrink-0 text-slate-400" /><input type="search" aria-label="Search artists, songs and genres" placeholder="Search artists, songs, genres…" value={q} onChange={(e) => setQ(e.target.value)} className="!min-h-[46px]" /></form>
    <div role="group" aria-label="Show" className="snap !gap-2">{VIEWS.map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className="chip !px-5 !py-2.5 font-semibold">{v}</button>)}</div>
    {view === "For you" && <div className="space-y-8">{!week ? <Bones note={note} /> : <>{week.artists.length ? <section className="space-y-3"><Head title="Recommended for you" /><ArtistCards list={week.artists} /></section> : null}<Shelf songs={week.songs} title="Songs to hear" href="/discover?tab=week" />
      <section className="space-y-3"><Head title="Genres" /><ul className="snap !gap-3">{GENRES.slice(0, 12).map((g) => <li key={g} className="w-[6.6rem] sm:w-32"><div className="[&>button]:w-full"><Tile g={g} go={pick} /></div></li>)}</ul></section>{!!faces.length && <section className="space-y-4"><Head title={rising?.length ? "Trending artists" : "Artists on Musi"} href="/discover?tab=radar" /><Faces list={faces.slice(0, 12)} /></section>}{today}</>}</div>}
    {view === "Trending" && <div className="grid gap-10 lg:grid-cols-2"><section className="space-y-3"><Head title="Top songs this week" href="/discover?tab=charts" more="Full chart" />{top?.length ? <Songs ranked list={top.slice(0, 10)} label="Top songs" /> : <p className="text-slate-400">{top ? "Nothing’s charted yet this week. Every like and play counts." : "Loading…"}</p>}</section><section className="space-y-3"><Head title="Artists on the rise" href="/discover?tab=radar" /><ul>{rising?.slice(0, 10).map((a) => row(a, a.new_followers ? `+${plural(a.new_followers, "follower")} this week` : plural(a.followers, "follower")))}</ul>{rising && !rising.length && <p className="text-slate-400">It’s been a quiet week. Artists show here when they pick up new fans.</p>}</section></div>}
    {view === "Artists" && <section>{all?.length ? <ul className="grid gap-x-10 md:grid-cols-2">{all.map((a) => row(a, [a.tags[0], a.location, plural(a.followers, "follower")].filter(Boolean).join(", ")))}</ul> : <p className="text-slate-400">{all ? "No artists have shared a song yet." : "Loading…"}</p>}</section>}
    {view === "Genres" && (genre ? <section className="space-y-4"><div className="flex items-center gap-3"><h2 className="mr-auto text-2xl">{genre}</h2><button className="chip !px-4 !py-2" onClick={() => setGenre("")}>All genres</button></div>{inGenre?.length ? <ul className="grid gap-x-10 md:grid-cols-2">{inGenre.map((a) => row(a, [a.location, plural(a.songs, "song")].filter(Boolean).join(", ")))}</ul> : <p className="text-slate-400">{inGenre ? `Nobody has shared any ${genre} yet. You could be first.` : gn}</p>}</section> : <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">{GENRES.map((g) => <Tile key={g} g={g} go={pick} />)}</div>)}
    {view === "Explore" && rooms}</main>;
}
