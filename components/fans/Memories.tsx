"use client";
import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Check, Heart, Lock, Music, Ticket, Trash2 } from "lucide-react";
import { call, main, useCall } from "@/lib/explore";
import { today } from "@/lib/ultra";
import { Chips, Line, Picture, Say, Sheet, Words, day } from "./Bits";
type Kind = "own" | "gig" | "club" | "mission" | "found";
type Memory = { id: string; kind: Kind; title: string; about: string; day: string; picture: string; link: string };
const LOOK = { own: [Heart, "#db2777"], gig: [Ticket, "#d97706"], club: [BadgeCheck, "#7c3aed"], mission: [Check, "#059669"], found: [Music, "#2563eb"] } as const;
export default function Memories() {
  const { data, note, load } = useCall<Memory[]>("memory_all"), [show, setShow] = useState<"all" | Kind>("all"), [add, setAdd] = useState(false), [pic, setPic] = useState(""), [say, setSay] = useState(""), list = data?.filter((m) => show === "all" || m.kind === show) ?? [];
  return <div className="space-y-5"><p className="flex items-start gap-2 text-slate-300"><Lock size={18} className="mt-1 shrink-0" aria-hidden />Your own music timeline. Only you can see it. Gigs, clubs, missions and new artists go in by themselves.</p><button className={main} onClick={() => { setPic(""); setAdd(true); }}>Add a memory</button>
    <Chips label="Show" list={[["all", "Everything"], ["own", "Mine"], ["gig", "Gigs"], ["found", "New artists"], ["club", "Clubs"], ["mission", "Missions"]] as const} value={show} onPick={setShow} /><Say>{say}</Say><p role="status" className="empty:hidden">{note}</p>
    <ol className="relative space-y-5 border-l-2 border-white/15 pl-7">{list.map((m, i) => { const [Icon, c] = LOOK[m.kind], year = m.day.slice(0, 4); return <li key={m.id} className="relative">{year !== list[i - 1]?.day.slice(0, 4) && <h2 className="mb-3 text-2xl font-extrabold">{year}</h2>}<div className="glass relative space-y-3 p-5"><span className="absolute -left-[46px] top-5 grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: c }}><Icon size={17} aria-hidden /></span><div className="flex items-start gap-3"><div className="mr-auto min-w-0"><p className="text-slate-400">{day(m.day)}</p><h3 className="break-words text-xl font-bold">{m.link ? <Link href={m.link} className="hover:underline">{m.title}</Link> : m.title}</h3></div>{m.kind === "own" && <button aria-label={`Delete ${m.title}`} className="p-2 text-slate-400" onClick={async () => { if (!confirm("Delete this memory?")) return; setSay((await call("memory_drop", { m: m.id })).error); load(); }}><Trash2 size={17} /></button>}</div>{m.about && <p className="whitespace-pre-wrap break-words text-slate-300">{m.about}</p>}{m.picture && <img src={m.picture} alt={m.title} className="max-h-96 rounded-2xl" />}</div></li>; })}</ol>
    {data && !list.length && <p className="text-slate-400">Nothing here yet. Add your first gig, a song that got you through something, or a photo from a night out.</p>}
    {add && <Sheet title="Add a memory" go="Keep it" onClose={() => { setAdd(false); load(); }} save={async (f) => (await call("memory_add", { j: { title: f.get("title"), about: f.get("about"), day: f.get("day"), picture: pic } })).error}><Line label="What happened?" name="title" required maxLength={80} placeholder="e.g. The first time I heard Low Tide" /><Line label="When?" name="day" type="date" required max={today()} defaultValue={today()} /><Words label="Tell the story" name="about" maxLength={600} /><Picture value={pic} onPick={setPic} /></Sheet>}</div>;
}
