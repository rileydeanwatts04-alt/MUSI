"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Radio } from "lucide-react";
import Avatar from "@/components/Avatar";
import Host from "@/components/live/Host";
import Watch from "@/components/live/Watch";
import { db } from "@/lib/supabase";

type Live = { id: string; title: string; host: string; hearts: number; profiles: { name: string; avatar: string } | null };
function Lives() {
  const q = useSearchParams(), id = q.get("id"), busk = q.get("busk") === "1", [list, setList] = useState<Live[]>([]), [hosting, setHosting] = useState(busk), [note, setNote] = useState("Loading…");
  const load = useCallback(async () => { if (!db || document.hidden) return; const { data, error } = await db.from("lives").select("id,title,host,hearts,profiles!lives_host_fkey(name,avatar)").is("ended_at", null).gt("seen_at", new Date(Date.now() - 45000).toISOString()).order("created_at", { ascending: false }).limit(50); if (error) return setNote(`Couldn’t load lives: ${error.message}`); setList(data as unknown as Live[]); setNote(""); }, []);
  useEffect(() => { if (id || hosting) return; load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [id, hosting, load]);
  if (id) return <Watch key={id} id={id} />;
  if (hosting) return <Host busk={busk} onClose={() => setHosting(false)} />;
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6"><div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h1 className="text-3xl font-bold">Live</h1><p className="text-slate-300">Play, write or just hang out with whoever’s watching.</p></div><button className="flex items-center gap-2 rounded-full bg-red-600 px-6 py-3 font-semibold" onClick={() => setHosting(true)}><Radio size={18} />Go live</button></div>
      <p role="status" className="text-slate-400 empty:hidden">{note}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((l) => <Link key={l.id} href={`/live?id=${l.id}`} className="glass flex flex-col gap-4 p-5 hover:border-purple"><div className="flex items-center gap-3"><Avatar src={l.profiles?.avatar || undefined} name={l.profiles?.name ?? "Member"} className="h-12 w-12" /><b className="min-w-0 truncate">{l.profiles?.name}</b><b className="ml-auto rounded-full bg-red-600 px-3 py-1 text-xs">LIVE</b></div><p className="break-words text-lg font-semibold">{l.title}</p></Link>)}</div>
      {!list.length && !note && <div className="glass space-y-3 p-8 text-center"><img src="/mascot/sing.svg" alt="" className="mx-auto h-32" /><p className="text-lg">No one’s live right now. Be the first tonight!</p></div>}</main>
  );
}
export default function Page() { return <Suspense><Lives /></Suspense>; }
