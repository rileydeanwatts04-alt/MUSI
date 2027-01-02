"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { Cover } from "@/components/sig/SongCard";
import { DateBox, price } from "@/components/home/GigCard";
import { tune } from "@/components/discover/Stations";
import { usePlayer, type Track } from "@/lib/player";
import { db } from "@/lib/supabase";
type Pic = { id: string; image: string; video: string; body: string };
// Their photos and videos as a wall of squares. A few at a time, because pictures are big.
export function Pictures({ who, onEmpty }: { who: string; onEmpty: () => void }) {
  const [list, setList] = useState<Pic[]>([]), [more, setMore] = useState(false), [busy, setBusy] = useState(true);
  const load = async (from: number) => { setBusy(true); const { data } = await db!.from("posts").select("id,image,video,body").eq("author", who).eq("removed", false).neq("image", "").order("created_at", { ascending: false }).range(from, from + 9); const d = (data ?? []) as Pic[]; setBusy(false); setMore(d.length > 9); setList((l) => [...(from ? l : []), ...d.slice(0, 9)]); if (!from && !d.length) onEmpty(); };
  useEffect(() => { load(0); }, [who]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="space-y-4"><ul className="grid grid-cols-3 gap-1 sm:gap-2">{list.map((p) => <li key={p.id}><Link href={`/community?post=${p.id}`} aria-label={["📷", "🎬", "🎵"].includes(p.body) ? "Open post" : p.body.slice(0, 80)} className="group relative block aspect-square overflow-hidden rounded-lg bg-[#130c20]"><img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />{p.video && <Play size={20} fill="#fff" strokeWidth={0} className="absolute right-2 top-2" />}</Link></li>)}{busy && !list.length && Array.from({ length: 6 }, (_, i) => <li key={i} className="bone aspect-square rounded-lg" />)}</ul>{more && <button disabled={busy} className="chip mx-auto !px-6 !py-2" onClick={() => load(list.length)}>More</button>}</div>;
}
export function Music({ who, name, mine }: { who: string; name: string; mine: boolean }) {
  const [list, setList] = useState<Track[] | null>(null);
  useEffect(() => { db!.from("posts").select("id,body,audio").eq("author", who).neq("audio", "").eq("removed", false).order("created_at", { ascending: false }).limit(60).then(({ data }) => setList((data ?? []).map((p) => ({ id: p.id, title: ["🎵", ""].includes(p.body.trim()) ? `Song by ${name}` : p.body.split("\n")[0].slice(0, 80), by: name, byId: who, audio: p.audio })))); }, [who, name]);
  if (!list) return <div className="bone h-40 rounded-2xl" />; if (!list.length) return <p className="py-8 text-center text-slate-400">{mine ? "You haven’t shared a song yet. Tap Create to post your first." : `${name} hasn’t shared a song yet.`}</p>;
  return <div className="space-y-4"><div className="flex flex-wrap gap-2"><button onClick={() => usePlayer.getState().play(list)} className="press rounded-xl bg-purple px-6 py-2.5 font-semibold">Play all</button><button onClick={() => tune(`${name} radio`, "artist", who)} className="press rounded-xl bg-white/10 px-5 py-2.5 font-semibold">{name} radio</button></div><ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">{list.map((t, i) => <li key={t.id} className="min-w-0"><Cover t={t} list={list} at={i} className="aspect-square w-full rounded-2xl" /><b className="mt-2 line-clamp-2 break-words font-semibold leading-snug">{t.title}</b></li>)}</ul></div>;
}
export function Gigs({ who, name, mine }: { who: string; name: string; mine: boolean }) {
  const [list, setList] = useState<{ id: string; title: string; venue: string; town: string; starts_at: string; price: string }[] | null>(null);
  useEffect(() => { db!.from("gigs").select("id,title,venue,town,starts_at,price").eq("author", who).eq("status", "approved").gte("starts_at", new Date().toISOString()).order("starts_at").limit(30).then(({ data }) => setList(data ?? [])); }, [who]);
  if (!list) return <div className="bone h-24 rounded-2xl" />; if (!list.length) return <p className="py-8 text-center text-slate-400">{mine ? <>Nothing coming up. <Link href="/gigs" className="font-semibold text-purple underline">List a gig</Link></> : `${name} has no gigs coming up.`}</p>;
  return <ul className="space-y-3">{list.map((g) => <li key={g.id}><Link href={`/gigs?id=${g.id}`} className="glass flex items-center gap-4 p-3 hover:border-purple"><DateBox at={g.starts_at} /><span className="min-w-0 flex-1"><b className="block truncate">{g.title}</b><span className="block truncate text-sm text-slate-400">{g.venue}, {g.town}</span></span><span className="text-sm text-amber-300">{price(g.price)}</span></Link></li>)}</ul>;
}
