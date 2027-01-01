"use client";
import Link from "next/link";
import { useCall, when } from "@/lib/explore";
import { EVENTS, state, type Ev } from "@/lib/events";
// What's on, for the Home page. Shows nothing when there's nothing on.
export default function Now() {
  const { data } = useCall<Ev[]>("event_all"), list = (data ?? []).filter((e) => state(e) === "live" || (state(e) === "soon" && e.kind !== "afterhours" && +new Date(e.starts) < Date.now() + 1728e5)).sort((a, b) => Number(b.kind === "takeover") - Number(a.kind === "takeover")).slice(0, 4);
  if (!list.length) return null; const [first, ...rest] = list, k = EVENTS[first.kind], live = state(first) === "live";
  return <section aria-label="What’s on" className="grid overflow-hidden glow rounded-3xl bg-[#130c20] lg:grid-cols-[1.25fr_1fr]"><Link href={`/events?id=${first.id}`} className="group flex min-h-44 flex-col justify-between gap-10 p-6 text-white sm:p-9" style={{ background: "linear-gradient(140deg,#7a2bff,#2a0a66)" }}><span className="flex items-center gap-2 font-semibold">{live && <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-white" />}{live ? "On now" : when(first.starts)}</span><span className="min-w-0"><span className="block break-words text-3xl font-bold leading-tight sm:text-4xl">{first.title}</span><span className="mt-2 block text-lg">{first.by ? `${k.name} by ${first.by.name}` : k.name}</span></span></Link>
    <ul className="divide-y divide-line px-6 py-2 sm:px-8">{rest.map((e) => <li key={e.id}><Link href={`/events?id=${e.id}`} className="block py-4 hover:underline"><span className="block text-sm text-slate-400">{state(e) === "live" ? "On now" : when(e.starts)}</span><span className="block break-words text-lg font-semibold">{e.title}</span><span className="text-slate-300">{e.by ? `${EVENTS[e.kind].name} by ${e.by.name}` : EVENTS[e.kind].name}</span></Link></li>)}<li><Link href="/events" className="block py-4 font-semibold">All events</Link></li></ul></section>;
}
