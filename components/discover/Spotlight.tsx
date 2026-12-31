"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import Avatar from "@/components/Avatar";
import { PlusBadge } from "@/components/Badges";
import { db } from "@/lib/supabase";
import { songUrl } from "@/lib/audio";
import { track } from "@/lib/premium";
type Pick = { id: string; artist: string; name: string; avatar: string; plus: string; post: string; body: string; audio: string; note: string; month: string };
export default function Spotlight() {
  const [list, setList] = useState<Pick[] | null>(null), [note, setNote] = useState("Loading…");
  useEffect(() => { db!.rpc("spotlight").then(({ data, error }) => { setNote(error?.message ?? ""); setList((data ?? []) as Pick[]); }); }, []);
  return <div className="space-y-5"><section className="pl-hero rounded-[28px] p-7"><h2 className="flex items-center gap-3 text-3xl font-extrabold"><Star className="fill-amber-300 text-amber-300" />Artist Spotlight</h2><p className="mt-2 max-w-lg text-lg text-white/85">Artists the Musi team loves right now, picked by hand after listening. Nobody can pay for a place.</p></section>
    <p role="status" className="empty:hidden">{note}</p>
    <div className="grid gap-4 md:grid-cols-2">{list?.map((s) => <article key={s.id} className="glass space-y-3 p-5"><div className="flex items-center gap-3"><Avatar src={s.avatar || undefined} name={s.name} className="h-16 w-16 text-2xl" /><div className="min-w-0"><p className="flex flex-wrap items-center gap-2"><Link href={`/user?id=${s.artist}`} className="truncate text-lg font-bold hover:underline">{s.name}</Link><PlusBadge tier={s.plus} /></p><p className="text-slate-400">{new Date(s.month).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p></div></div>{s.body !== "🎵" && <p className="break-words">{s.body}</p>}<audio controls preload="none" src={songUrl(s.audio)} className="h-11 w-full" onPlay={() => track("play", [s.post])} />{s.note && <p className="border-l-2 border-purple pl-3 text-slate-300">“{s.note}” <span className="text-slate-500">The Musi team</span></p>}</article>)}</div>
    {list && !list.length && !note && <p className="text-slate-400">The first artists haven’t been picked yet.</p>}<Link href="/premium?tab=Artist" className="chip w-fit !px-5 !py-2">Send in your song</Link></div>;
}
