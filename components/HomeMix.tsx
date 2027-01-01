"use client";
import Link from "next/link";
import Songs from "@/components/discover/Songs";
import { Follow } from "@/components/discover/Follow";
import type { WeekData } from "@/components/discover/Week";
import { useCall } from "@/lib/explore";
// Songs and artists picked for this person. Shows nothing at all until there's something real to show.
export default function HomeMix() {
  const { data: d } = useCall<WeekData>("my_week"); if (!d || !(d.songs.length || d.artists.length)) return null;
  const head = (name: string, link = false) => <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">{name}</h2>{link && <Link href="/discover?tab=week" className="shrink-0 text-purple underline">See this week</Link>}</div>;
  return <div className={`grid items-start gap-5 ${d.songs.length && d.artists.length ? "lg:grid-cols-2" : ""}`}>{!!d.songs.length && <section className="min-w-0 space-y-3">{head("Songs to hear", !d.artists.length)}<Songs list={d.songs.slice(0, 3)} label="Songs to hear" /></section>}{!!d.artists.length && <section className="min-w-0 space-y-3">{head("Artists for you", true)}{d.artists.slice(0, 3).map((a) => <Follow key={a.id} a={a} />)}</section>}</div>;
}
