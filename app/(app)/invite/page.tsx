"use client";
import Bones from "@/components/Bones";
import { useState } from "react";
import { Copy, Users } from "lucide-react";
import Avatar from "@/components/Avatar";
import { Badge } from "@/components/Badges";
import { Person, Say, type Who } from "@/components/fans/Bits";
import { call, field, main, useCall } from "@/lib/explore";
type Inv = { code: string; people: Who[]; count: number; by: Who | null; can: boolean; founding: number | null; left: number };
export default function Invite() {
  const { data: d, note, load } = useCall<Inv>("invite_mine"), [say, setSay] = useState(""), [code, setCode] = useState("");
  if (!d) return <main className="p-6"><Bones note={note} tall /></main>;
  const link = `https://rileydeanwatts04-alt.github.io/MUSI/?invite=${d.code}`, text = `Come and join me on Musi, the app for musicians. Use my code ${d.code} when you join: ${link}`, need = Math.max(0, 3 - d.count);
  return <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
    <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#7c3aed] via-[#be185d] to-[#f59e0b] p-6 sm:p-10"><h1 className="text-4xl font-extrabold sm:text-5xl">Bring your band</h1><p className="mt-3 max-w-lg text-lg">{need ? `Get ${need === 3 ? "3 friends" : `${need} more`} to join with your code and you’ll unlock the Bandleader badge.` : "You did it. The Bandleader badge is on your profile."}</p><div className="mt-6 flex items-center gap-3">{[0, 1, 2].map((i) => d.people[i] ? <Avatar key={i} src={d.people[i].avatar || undefined} name={d.people[i].name} className="h-16 w-16" /> : <span key={i} className={`grid h-16 w-16 place-items-center rounded-full ${i < d.count ? "bg-white text-[#7c3aed]" : "border-2 border-dashed border-white/70"}`}><Users size={24} /></span>)}<span className={d.count > 2 ? "" : "opacity-40"}><Badge id="bandleader" size={64} /></span></div>
      <div className="mt-7 flex flex-wrap items-center gap-3"><span className="rounded-2xl bg-black/35 px-6 py-3 text-3xl font-extrabold tracking-widest">{d.code}</span><button className="flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-[#7c3aed]" onClick={() => navigator.clipboard.writeText(text).then(() => setSay("Copied. Paste it to your friends.")).catch(() => setSay("That didn’t copy. Send them your code instead."))}><Copy size={18} />Copy my invite</button></div></section><Say>{say}</Say>
    {d.founding && <section className="flex flex-wrap items-center gap-5 rounded-[24px] bg-gradient-to-r from-amber-200 to-amber-500 p-6 text-[#2b1500]"><Badge id="founding-member" size={72} /><p className="min-w-0 flex-1 text-lg"><b className="block text-3xl">Founding Member #{d.founding}</b>{d.founding <= 10 && "The first 10 also get musi ULTRA for life. "}Only the first 1,000 people get a number, and nobody else will ever have yours. {d.left > 0 && `${d.left.toLocaleString("en-GB")} left.`}</p></section>}
    {d.by ? <p className="glass p-5">{d.by.name} invited you to Musi.</p> : d.can && <form className="glass space-y-3 p-5" onSubmit={async (e) => { e.preventDefault(); const { data, error } = await call<string>("invite_use", { c: code }); setSay(error || `Thanks! ${data} will be told you joined.`); if (!error) load(); }}><label className="block text-lg font-semibold">Did someone invite you?<input value={code} required maxLength={12} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Their code" className={field} /></label><button className={main}>Use code</button></form>}
    {!!d.people.length && <section className="space-y-3"><h2 className="text-xl font-bold">People you brought</h2><ul className="grid gap-3 sm:grid-cols-2">{d.people.map((p) => <li key={p.id} className="glass p-4"><Person p={p} /></li>)}</ul></section>}</main>;
}
