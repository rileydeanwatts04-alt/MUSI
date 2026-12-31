"use client";
import { useState } from "react";
import Link from "next/link";
import { Radio } from "lucide-react";
import Avatar from "@/components/Avatar";
import Badges from "@/components/Badges";
import Report from "@/components/Report";
import { main, useCall, when } from "@/lib/explore";
import { videoUrl } from "@/lib/video";
import { AWARDS, country, flag, type Act } from "@/lib/vision";
import { Cheer } from "./Bits";
import Clip from "@/components/play/Clip";
import Papers from "./Papers";
import Poster from "./Poster";
type Full = Act & { year: number; title: string; rounds: { id: string; name: string; starts: string; place: number | null; score: number | null; through: boolean | null }[] };
// A country's own page: the artist, their song, their room and how they've done.
export default function Entry({ id }: { id: string }) {
  const { data: a, note } = useCall<Full | null>("vision_entry", { e: id }), [flagged, setFlagged] = useState(false), [say, setSay] = useState("");
  if (!a) return <p role="status">{note || "That country’s page isn’t open yet."}</p>;
  return <div className="space-y-7"><section className="relative overflow-hidden rounded-[32px]"><img src={flag(a.country)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" /><div className="absolute inset-0 bg-gradient-to-t from-[#0f0a1c] via-[#0f0a1c]/65 to-[#0f0a1c]/20" /><div className="relative space-y-3 p-7 pt-28 sm:p-10 sm:pt-36"><Avatar src={a.by.avatar || undefined} name={a.by.name} className="h-28 w-28 text-4xl ring-4 ring-white/70" /><h2 className="break-words text-[clamp(2.2rem,8vw,4.2rem)] font-extrabold leading-none">{country(a.country)}</h2><p className="flex flex-wrap items-center gap-2 text-xl"><Link href={`/user?id=${a.by.id}`} className="font-bold underline">{a.by.name}</Link><Badges list={a.by.badges} role={a.by.role} plus={a.by.plus} max={1} /></p><p className="break-words text-lg">“{a.song}”</p>{a.award && <p className="flex flex-wrap gap-2">{a.award.split(",").map((k) => <b key={k} className="rounded-full bg-amber-300 px-4 py-1.5 text-[#2b1500]">{AWARDS[k as keyof typeof AWARDS]} {a.year}</b>)}</p>}<div className="flex flex-wrap items-center gap-3 pt-2">{!a.mine && <Cheer a={a} />}{a.live && <Link href={`/live?id=${a.live}`} className="chip !bg-red-600 !px-5 !py-2.5 font-semibold"><Radio size={18} />Go into their room</Link>}{a.mine && !a.live && <Link href="/live" className={main}>Go live from my room</Link>}{a.club && <Link href={`/discover?tab=clubs&artist=${a.by.id}`} className="chip !px-5 !py-2.5">Fan club: {a.club}</Link>}</div></div></section><p role="status" className="text-purple empty:hidden">{say}</p>
    {a.video ? <section className="space-y-3"><h3 className="text-2xl font-bold">The performance</h3><video controls playsInline preload="none" poster={a.poster || undefined} src={videoUrl(a.video)} className="aspect-video w-full rounded-[24px] bg-black object-contain" aria-label={`${a.by.name} performs ${a.song}`} /></section> : <p className="glass p-5 text-slate-300">Their performance is shown for the first time on the night.</p>}{a.story && <section className="space-y-2"><h3 className="text-2xl font-bold">About the song</h3><p className="whitespace-pre-wrap break-words text-lg">{a.story}</p></section>}
    {!!a.rounds.length && <section className="space-y-3"><h3 className="text-2xl font-bold">Their shows</h3><ul className="space-y-2">{a.rounds.map((r) => <li key={r.id}><Link href={`/vision?round=${r.id}`} className="flex flex-wrap items-center gap-x-4 rounded-2xl bg-white/[.05] px-5 py-4"><b className="mr-auto">{r.name}</b><span className="text-slate-300">{r.place ? `Came ${r.place}${["th", "st", "nd", "rd"][r.place % 100 > 10 && r.place % 100 < 14 ? 0 : r.place % 10] ?? "th"} with ${r.score}${r.through ? ", through to the final" : ""}` : when(r.starts)}</span></Link></li>)}</ul></section>}{a.mine && <Papers quiet />}{a.mine && a.video && <Tok a={a} />}<Poster a={a} title={a.title} />{!a.mine && <button className="text-slate-400 underline" onClick={() => setFlagged(true)}>Report</button>}{flagged && <Report item={{ kind: "vision", id: a.id, name: `${a.by.name}’s entry` }} onClose={(n) => { setFlagged(false); setSay(n); }} />}</div>;
}

// Turns their performance into a tall video for TikTok.
function Tok({ a }: { a: { song: string; video?: string | null; by: { id: string; name: string; avatar: string }; country: string } }) { const [on, setOn] = useState(false); return <><button className="chip !px-6 !py-2.5" onClick={() => setOn(true)}>Make a TikTok</button>{on && <Clip title={a.song} sub={`Representing ${country(a.country)} in musiVISION`} people={[a.by]} video={videoUrl(a.video!)} onClose={() => setOn(false)} />}</>; }
