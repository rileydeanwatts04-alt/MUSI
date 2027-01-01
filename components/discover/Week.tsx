"use client";
import Link from "next/link";
import Bones from "@/components/Bones";
import Songs from "./Songs";
import { Follow } from "./Follow";
import { plural } from "@/components/fans/Bits";
import { useCall, when, type Artist, type Song } from "@/lib/explore";
export type WeekData = { me: { followers: number; likes: number; comments: number; plays: number }; songs: Song[]; artists: (Artist & { why: string })[]; gigs: { id: string; title: string; venue: string; town: string; starts_at: string }[] };
// Everything here is counted from the last seven days. Parts with nothing in them don't show.
export default function Week() {
  const { data: d, note } = useCall<WeekData>("my_week"); if (!d) return <Bones note={note} />;
  const mine = ([[d.me.followers, "new follower"], [d.me.plays, "play"], [d.me.likes, "like"], [d.me.comments, "comment"]] as [number, string][]).filter(([n]) => n), h = "text-xl font-bold";
  return <div className="space-y-8"><section className="rounded-3xl bg-gradient-to-br from-[#7a2bff] to-[#2a0a66] p-6 text-white sm:p-9"><h2 className="text-lg font-semibold">Your week</h2>{mine.length ? <p className="block mt-2 text-3xl font-bold leading-tight sm:text-4xl">{mine.map(([n, w]) => plural(n, w)).join(", ")}</p> : <p className="mt-1 text-lg">A quiet one. Share something and see what happens.</p>}<Link href="/community" className="mt-4 inline-block rounded-xl bg-white px-5 py-2.5 font-semibold text-[#22094f]">Share something</Link></section>
    {!!d.songs.length && <section className="space-y-3"><h2 className={h}>Songs people are playing</h2><Songs list={d.songs} label="Songs this week" /></section>}
    {!!d.artists.length && <section className="space-y-3"><h2 className={h}>Artists for you</h2><div className="grid gap-x-10 md:grid-cols-2">{d.artists.map((a) => <Follow key={a.id} a={a} />)}</div></section>}
    {!!d.gigs.length && <section className="space-y-3"><h2 className={h}>On in the next 7 days</h2><ul>{d.gigs.map((g) => <li key={g.id} className="border-b border-line"><Link href={`/gigs?id=${g.id}`} className="flex flex-wrap gap-x-4 py-3 hover:underline"><b className="min-w-0 flex-1 basis-40">{g.title}</b><span className="text-slate-300">{g.venue}, {g.town}</span><span className="text-slate-400">{when(g.starts_at)}</span></Link></li>)}</ul></section>}</div>;
}
