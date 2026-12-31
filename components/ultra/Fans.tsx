"use client";
import { useState } from "react";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import { useCall } from "@/lib/explore";
type Fan = { id: string; name: string; avatar: string; since: string; likes: number; comments: number; gigs: number };
const s = (n: number, w: string) => n && `${n} ${w}${n === 1 ? "" : "s"}`;
export default function Fans() {
  const { data, note } = useCall<Fan[]>("my_fans"), [show, setShow] = useState("top"), month = Date.now() - 30 * 864e5, list = (data ?? []).filter((f) => (show === "new" ? +new Date(f.since) > month : show === "quiet" ? !f.likes && !f.comments && !f.gigs : show === "gigs" ? f.gigs : true)); if (show === "new") list.sort((a, b) => +new Date(b.since) - +new Date(a.since));
  return <div className="space-y-4"><h2 className="text-2xl font-bold">Fans</h2><p className="text-slate-300">Your followers, with the ones who show up most first. It only counts what they do on your posts and at your gigs. You never see their email or location.</p><div className="flex flex-wrap gap-2">{[["top", "Biggest fans"], ["new", "New this month"], ["gigs", "Been to a gig"], ["quiet", "Quiet lately"]].map(([k, n]) => <button key={k} aria-pressed={show === k} onClick={() => setShow(k)} className={`chip !px-4 !py-2 ${show === k ? "!bg-purple" : ""}`}>{k === "quiet" ? "Not joined in yet" : n}</button>)}</div><p role="status" className="empty:hidden">{note}</p>
    <ul className="space-y-2">{list.slice(0, 200).map((f) => <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-white/[.04] p-3"><Avatar src={f.avatar || undefined} name={f.name} className="h-11 w-11" /><span className="min-w-0 flex-1"><Link href={`/user?id=${f.id}`} className="block truncate font-bold hover:underline">{f.name}</Link><span className="block text-slate-400">{[s(f.likes, "like"), s(f.comments, "comment"), s(f.gigs, "gig")].filter(Boolean).join(" · ") || `Following since ${new Date(f.since).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`}</span></span><Link href={`/messages?with=${f.id}`} className="chip">Message</Link></li>)}</ul>{data && !list.length && <p className="text-slate-400">Nobody here yet.</p>}</div>;
}
