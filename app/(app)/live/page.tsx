"use client";
import Bones from "@/components/Bones";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { livesNow, useSmall, type Live } from "@/lib/livephone";
import { Radio } from "lucide-react";
import Avatar from "@/components/Avatar";
import Host from "@/components/live/Host";
import Watch from "@/components/live/Watch";
import { db } from "@/lib/supabase";

function Lives() {
  const q = useSearchParams(), id = q.get("id"), busk = q.get("busk") === "1", go = q.get("go") === "1", router = useRouter(), small = useSmall(), [list, setList] = useState<Live[]>([]), [hosting, setHosting] = useState(busk || go), [note, setNote] = useState("Loading…");
  const load = useCallback(async () => { if (!db || document.hidden) return; try { setList(await livesNow()); setNote(""); } catch (e) { setNote(`Couldn’t load lives: ${(e as Error).message}`); } }, []);
  useEffect(() => { if (go) setHosting(true); }, [go]);
  useEffect(() => { if (id || hosting) return; load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [id, hosting, load]);
  if (id) return <Watch key={id} id={id} />;
  if (hosting) return <Host busk={busk} onClose={() => { setHosting(false); if (go || busk) router.replace("/live"); }} />;
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6"><div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h1 className="text-3xl font-bold">Live</h1><p className="text-slate-300">Play, write or just hang out with whoever’s watching.</p></div><button className="flex items-center gap-2 rounded-lg bg-red-600 px-6 py-3 font-semibold" onClick={() => setHosting(true)}><Radio size={18} />Go live</button></div>
      <Bones note={note} />
      {small ? <div className="grid grid-cols-2 gap-3">{list.map((l) => <Link key={l.id} href={`/live?id=${l.id}`} aria-label={`${l.profiles?.name ?? "Member"} is live: ${l.title}`} className="press relative flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#5b21b6] to-[#14062b] p-3 ring-1 ring-white/10">{l.profiles?.avatar ? <img src={l.profiles.avatar} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden className="absolute inset-x-0 top-[22%] text-center text-7xl font-extrabold text-white/25">{(l.profiles?.name ?? "M")[0]}</span>}<span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/30" /><b className="relative w-fit rounded-md bg-red-600 px-2 py-0.5 text-xs">LIVE</b><span className="relative min-w-0"><b className="line-clamp-2 break-words leading-tight">{l.title}</b><span className="block truncate text-sm text-white/80">{l.profiles?.name}</span></span></Link>)}</div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((l) => <Link key={l.id} href={`/live?id=${l.id}`} className="glass flex flex-col gap-4 p-5 hover:border-purple"><div className="flex items-center gap-3"><Avatar src={l.profiles?.avatar || undefined} name={l.profiles?.name ?? "Member"} className="h-12 w-12" /><b className="min-w-0 truncate">{l.profiles?.name}</b><b className="ml-auto rounded-lg bg-red-600 px-3 py-1 text-xs">LIVE</b></div><p className="break-words text-lg font-semibold">{l.title}</p></Link>)}</div>}
      {!list.length && !note && <div className="glass space-y-3 p-8 text-center"><img src="/mascot/sing.svg" alt="" className="mx-auto h-32" /><p className="text-lg">No one’s live right now. Be the first tonight!</p></div>}</main>
  );
}
export default function Page() { return <Suspense><Lives /></Suspense>; }
