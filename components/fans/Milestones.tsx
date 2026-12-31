"use client";
import { useState } from "react";
import { PartyPopper } from "lucide-react";
import Avatar from "@/components/Avatar";
import Link from "next/link";
import { isStill } from "@/lib/access";
import { call, useCall } from "@/lib/explore";
import { Say, day, type Who } from "./Bits";
type Mark = { by: Who; what: "followers" | "club" | "plays" | "songs" | "gigs"; n: number; at: string; mine: boolean; cheers: number; cheered: boolean };
const WORDS = { followers: ["First supporter", "supporters"], club: ["", "fan club members"], plays: ["", "plays"], songs: ["First song on Musi", "songs"], gigs: ["Played their first show", "shows played"] } as const, INK = { followers: "#7c3aed", club: "#be185d", plays: "#1d4ed8", songs: "#0f766e", gigs: "#b45309" };
export default function Milestones() {
  const { data, note, load } = useCall<Mark[]>("milestones"), [say, setSay] = useState(""), [pop, setPop] = useState("");
  return <div className="space-y-5"><p className="text-slate-300">Big moments for you, the artists you follow and the clubs you’re in. Musi counts them from what really happened.</p><Say>{say}</Say><p role="status" className="empty:hidden">{note}</p>
    <div className="grid gap-4 sm:grid-cols-2">{data?.map((m) => { const key = m.by.id + m.what + m.n, first = m.n === 1, c = INK[m.what]; return <article key={key} className="relative min-w-0 space-y-4 overflow-hidden rounded-[24px] p-6" style={{ background: `linear-gradient(145deg, ${c}, #150f22)` }}><div className="flex items-center gap-3"><Avatar src={m.by.avatar || undefined} name={m.by.name} className="h-12 w-12 shrink-0" /><div className="min-w-0"><Link href={`/user?id=${m.by.id}`} className="block truncate font-bold hover:underline">{m.mine ? "You" : m.by.name}</Link><p className="text-white/80">{day(m.at)}</p></div></div><h2 className="break-words font-extrabold">{first ? <span className="text-3xl">{m.mine && m.what === "gigs" ? "Played your first show" : WORDS[m.what][0]}</span> : <><span className="block text-5xl">{m.n.toLocaleString("en-GB")}</span><span className="text-xl">{WORDS[m.what][1]}</span></>}</h2>
      {m.mine ? <p className="font-semibold">{m.cheers ? `${m.cheers} ${m.cheers === 1 ? "person" : "people"} cheered` : "Well done."}</p> : <button disabled={m.cheered} className="flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-semibold text-[#24123f] disabled:bg-white/25 disabled:text-white" onClick={async () => { const { error } = await call("milestone_cheer", { who: m.by.id, key_: m.what + m.n }); setSay(error); if (!error && !isStill()) { setPop(key); setTimeout(() => setPop(""), 1500); } load(); }}><PartyPopper size={18} aria-hidden />{m.cheered ? "Cheered" : "Cheer"}{!!m.cheers && ` · ${m.cheers}`}</button>}
      {pop === key && <span aria-hidden className="cheer">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: ["#fbbf24", "#f472b6", "#34d399", "#60a5fa", "#fff"][i % 5], animationDelay: `${(i % 7) * 0.05}s` }} />)}</span>}</article>; })}</div>{data && !data.length && <p className="text-slate-400">No milestones yet. Share a song, or follow some artists to cheer them on.</p>}</div>;
}
