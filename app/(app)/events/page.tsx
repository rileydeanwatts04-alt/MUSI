"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Make from "@/components/events/Make";
import Room from "@/components/events/Room";
import { useCall, when } from "@/lib/explore";
import { EVENTS, state, type Ev, type Kind } from "@/lib/events";
import { FOUNDER, useAuth } from "@/lib/auth";
function Events() {
  const id = useSearchParams().get("id"), router = useRouter(), staff = useAuth((s) => s.user === FOUNDER || s.admins.includes(s.user)), { data, note } = useCall<Ev[]>("event_all"), [make, setMake] = useState<Kind | null>(null);
  if (id) return <Room key={id} id={id} staff={staff} />;
  const by = (s: string) => (data ?? []).filter((e) => state(e) === s), row = (title: string, list: Ev[]) => !!list.length && <section className="space-y-3"><h2 className="text-xl font-bold">{title}</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((e) => { const k = EVENTS[e.kind]; return <Link key={e.id} href={`/events?id=${e.id}`} className="flex min-h-48 flex-col overflow-hidden rounded-[24px] text-white" style={{ background: `linear-gradient(145deg, ${k.colour}, #150f22)` }}>{e.picture && <img src={e.picture} alt="" className="h-36 w-full object-cover" />}<span className="mt-auto block space-y-1 p-5"><span className="flex items-center gap-2 text-white/90"><k.icon size={17} />{k.name}</span><b className="block break-words text-xl font-extrabold">{e.title}</b><span className="block text-white/85">{[e.by?.name, e.kind === "afterhours" ? "10pm to 4am" : state(e) === "soon" ? when(e.starts) : state(e) === "live" ? `Until ${when(e.ends)}` : "Finished", e.songs ? `${e.songs} ${e.songs === 1 ? "song" : "songs"}` : "", e.going ? `${e.going} going` : ""].filter(Boolean).join(" · ")}</span></span></Link>; })}</div></section>;
  return <main className="mx-auto max-w-6xl space-y-7 p-4 sm:p-6"><div className="space-y-4"><h1 className="text-3xl font-extrabold">Events</h1><div className="flex flex-wrap gap-2">{(Object.keys(EVENTS) as Kind[]).filter((k) => k !== "afterhours" && (staff || !EVENTS[k].staff)).map((k) => { const K = EVENTS[k]; return <button key={k} className={`chip !px-5 !py-2.5 font-semibold ${K.staff ? "" : "!bg-purple"}`} onClick={() => setMake(k)}><K.icon size={17} />{k === "album" ? "Start a 24-Hour Album" : k === "first" ? "Host a First Listen" : `Start a ${K.name.replace(/s$/, "")}`}</button>; })}</div></div><p role="status" className="empty:hidden">{note}</p>
    {row("On now", by("live"))}{row("Coming up", by("soon"))}{row("Listen back", by("over"))}{make && <Make kind={make} onClose={(n) => { setMake(null); if (n) router.push(`/events?id=${n}`); }} />}</main>;
}
export default function Page() { return <Suspense><Events /></Suspense>; }
