"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Face } from "@/components/discover/Radar";
import { Chips, plural } from "@/components/fans/Bits";
import { useCall, type Artist } from "@/lib/explore";
import { AddGig, cityLink, Grid, shade, TownPick, useTown, type Gig } from "./Bits";
import { LinkCard, type Link as Wanted } from "./LinkUp";
import { VenueList, type Venue } from "./Venues";
type Town = { key: string; name: string; gigs: number; people: number; wanted: number };
type City = { name: string; mine: boolean; gigs: Gig[]; venues: Venue[]; people: Artist[]; groups: { id: string; name: string; about: string; members: number }[]; wanted: Wanted[] };
// A drawn skyline, a little different for every place.
const Skyline = ({ name }: { name: string }) => { const n = Array.from(name.repeat(6)).slice(0, 26).map((c, i) => 30 + ((c.charCodeAt(0) * (i + 7)) % 70)); return <svg aria-hidden viewBox="0 0 520 110" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-28 w-full text-black/45" fill="currentColor">{n.map((h, i) => <g key={i}><rect x={i * 20} y={110 - h} width={i % 3 ? 20 : 17} height={h} />{h > 85 && <rect x={i * 20 + 8} y={110 - h - 12} width={3} height={12} />}</g>)}</svg>; };
const Groups = ({ list }: { list: City["groups"] }) => <div className="grid gap-4 sm:grid-cols-2">{list.map((g) => <Link key={g.id} href={`/groups?id=${g.id}`} className="glass block min-w-0 space-y-1 p-5 hover:border-purple"><b className="block break-words text-lg">{g.name}</b><span className="line-clamp-2 block text-slate-300">{g.about}</span><span className="text-slate-400">{plural(g.members, "member")}</span></Link>)}</div>;
export default function Cities() { const t = useSearchParams().get("town"); return t ? <Home key={t} town={t} /> : <List />; }
function List() {
  const { data, note } = useCall<Town[]>("city_list"), router = useRouter(), [q, setQ] = useState(""), l = data?.filter((t) => t.name.toLowerCase().includes(q.trim().toLowerCase())) ?? [];
  return <div className="space-y-5"><p className="text-slate-300">Every town and city with people or gigs on Musi gets its own music homepage.</p><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(cityLink(q.trim())); }}><input type="search" aria-label="Find a city" placeholder="Find a town or city" value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-line px-4 py-2.5" /><button className="rounded-full bg-purple px-6 py-2.5 font-semibold">Go</button></form><p role="status" className="empty:hidden">{note}</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{l.map((t) => <button key={t.key} onClick={() => router.push(cityLink(t.name))} className="relative flex min-h-44 min-w-0 flex-col overflow-hidden rounded-[24px] p-5 text-left" style={{ background: `linear-gradient(165deg, ${shade(t.key)}, #1a1128)` }}><Skyline name={t.key} /><b className="relative break-words text-2xl font-extrabold">{t.name}</b><span className="relative">{[t.gigs && plural(t.gigs, "gig"), t.people && plural(t.people, "musician and fan", "musicians and fans"), t.wanted && `${t.wanted} looking for people`].filter(Boolean).join(" · ")}</span></button>)}</div>{data && !l.length && <p className="text-slate-400">{q ? "Press Go to open that place’s page." : "No places yet. Add your town to your profile to start one."}</p>}</div>;
}
const Part = ({ title, show, none, children }: { title: string; show: boolean; none: string; children: React.ReactNode }) => <section className="space-y-4"><h3 className="text-2xl font-bold">{title}</h3>{show ? children : <p className="text-slate-400">{none}</p>}</section>;
function Home({ town }: { town: string }) {
  const { data: c, note, load } = useCall<City | null>("city_get", { town_: town }), router = useRouter();
  if (!c) return <p role="status">{note || "Type the name of a town or city."}</p>;
  return <div className="space-y-8"><button className="text-slate-300 underline" onClick={() => router.push("/discover?tab=cities")}>All cities</button><section className="relative min-h-64 overflow-hidden rounded-[28px] p-7 sm:p-10" style={{ background: `linear-gradient(160deg, ${shade(c.name.toLowerCase())}, #1a1128)` }}><Skyline name={c.name.toLowerCase()} /><h2 className="relative break-words text-5xl font-extrabold">{c.name}</h2><p className="relative mt-2 text-lg">{c.mine ? "Your home town" : "On Musi"}</p></section>
    <section className="space-y-4"><h3 className="text-2xl font-bold">Gigs</h3>{c.gigs.length ? <Grid list={c.gigs} /> : <AddGig words={`No gigs listed in ${c.name} yet.`} />}</section><Part title="Local artists and fans" show={!!c.people.length} none={`Nobody’s put ${c.name} on their profile yet.`}><div className="grid gap-4 md:grid-cols-2">{c.people.map((a) => <Face key={a.id} a={a} />)}</div></Part><Part title="Venues" show={!!c.venues.length} none="No venues yet. One appears when a gig is listed there."><VenueList list={c.venues} /></Part><Part title="Communities" show={!!c.groups.length} none={`No communities yet. Start one in Groups with ${c.name} in its name.`}><Groups list={c.groups} /></Part><Part title="Opportunities" show={!!c.wanted.length} none="Nobody’s looking for people here right now."><div className="grid gap-4 md:grid-cols-2">{c.wanted.map((l) => <LinkCard key={l.id} l={l} reload={load} />)}</div></Part></div>;
}
// Local Scene: the same town, but for browsing who and what is there.
export function Scene() {
  const [town, setTown] = useTown();
  return <div className="space-y-5"><p className="text-slate-300">The musicians, venues and communities in one place.</p><TownPick town={town ?? ""} onTown={setTown} />{town ? <Browse key={town} town={town} /> : town === "" && <p className="text-slate-400">Add a town to look around.</p>}</div>;
}
function Browse({ town }: { town: string }) {
  const { data: c, note } = useCall<City | null>("city_get", { town_: town }), [tab, setTab] = useState<"people" | "venues" | "groups">("people"), [tag, setTag] = useState(""), tags = Array.from(new Set(c?.people.flatMap((p) => p.tags) ?? [])), people = c?.people.filter((p) => !tag || p.tags.includes(tag)) ?? [];
  if (!c) return <p role="status">{note}</p>;
  return <><Chips label="Show" list={[["people", `Musicians (${c.people.length})`], ["venues", `Venues (${c.venues.length})`], ["groups", `Communities (${c.groups.length})`]] as const} value={tab} onPick={setTab} />{tab === "people" ? <>{tags.length > 1 && <label className="font-semibold">They’re a <select className="ml-2 rounded-xl bg-line px-3 py-2 font-normal" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">Anyone</option>{tags.map((t) => <option key={t}>{t}</option>)}</select></label>}<div className="grid gap-4 md:grid-cols-2">{people.map((a) => <Face key={a.id} a={a} />)}</div></> : tab === "venues" ? <VenueList list={c.venues} /> : <Groups list={c.groups} />}{!c[tab].length && <p className="text-slate-400">None in {c.name} yet.</p>}<Link href={cityLink(c.name)} className="chip w-fit !px-5 !py-2.5">Open {c.name}’s page</Link></>;
}
