"use client";
import Link from "next/link";
import { useCall, when } from "@/lib/explore";
import { EVENTS, state, type Ev } from "@/lib/events";
// What's on, for the Home page. Shows nothing when there's nothing on.
export default function Now() {
  const { data } = useCall<Ev[]>("event_all"), list = (data ?? []).filter((e) => state(e) === "live" || (state(e) === "soon" && e.kind !== "afterhours" && +new Date(e.starts) < Date.now() + 1728e5)).sort((a, b) => Number(b.kind === "takeover") - Number(a.kind === "takeover")).slice(0, 4);
  return list.length ? <section aria-label="What’s on" className="grid gap-3 sm:grid-cols-2">{list.map((e) => { const k = EVENTS[e.kind]; return <Link key={e.id} href={`/events?id=${e.id}`} className="flex items-center gap-4 rounded-[24px] p-5 text-white" style={{ background: `linear-gradient(140deg, ${k.colour}, #150f22)` }}><k.icon size={30} className="shrink-0" /><span className="min-w-0"><b className="block truncate text-lg">{e.title}</b><span className="block truncate text-white/85">{state(e) === "live" ? "On now" : when(e.starts)} · {e.by ? `${k.name} by ${e.by.name}` : k.name}</span></span></Link>; })}</section> : null;
}
