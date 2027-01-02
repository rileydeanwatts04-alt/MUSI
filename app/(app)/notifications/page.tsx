"use client";
import Bones from "@/components/Bones";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AtSign, CalendarHeart, Crown, Heart, Lightbulb, MessageCircle, MessagesSquare, Radio, ShieldAlert, Users, SlidersHorizontal, Ticket, UserPlus } from "lucide-react";
import { db } from "@/lib/supabase";
import { usePremium } from "@/lib/premium";

type N = { id: string; kind: "like" | "comment" | "follow" | "gig" | "idea" | "collab" | "live" | "mod" | "group" | "plus" | "tag" | "news"; link?: string; post: string | null; grp: string | null; collab: string | null; body: string; read: boolean; created_at: string; actor: { id: string; name: string } | null };
const icons = { like: Heart, comment: MessageCircle, follow: UserPlus, gig: Ticket, idea: Lightbulb, collab: Users, live: Radio, mod: ShieldAlert, group: MessagesSquare, plus: Crown, tag: AtSign, news: CalendarHeart };
const words = (n: N) => (n.kind === "like" ? "liked your post" : n.kind === "follow" ? "started following you" : n.kind === "comment" ? `commented: “${n.body}”` : n.body);
const KIND: Record<string, string[]> = { People: ["like", "comment", "follow", "tag"], Groups: ["group", "collab"], "Music and gigs": ["news", "gig", "live"], Musi: ["mod", "idea", "plus"] };
export default function Notifications() {
  const bell = usePremium((s) => s.style?.bell), [list, setList] = useState<N[]>([]), [note, setNote] = useState("Loading…"), [view, setView] = useState("");
  const load = useCallback(async () => {
    if (!db) return;
    const { data, error } = await db.from("notifications").select("id,kind,link,post,collab,grp,body,read,created_at,actor:profiles!notifications_actor_fkey(id,name)").order("created_at", { ascending: false }).limit(100);
    if (error) return setNote(error.message);
    setList(data as unknown as N[]); setNote(data.length ? "" : "Nothing yet. Likes, comments, new followers and gig decisions appear here.");
    if (data.some((n) => !n.read)) { await db.from("notifications").update({ read: true }).eq("read", false); dispatchEvent(new Event("musi-read")); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const shown = list.filter((n) => !view || KIND[view].includes(n.kind)), rows: (N & { more: string[] })[] = [];
  // Likes on the same post, and new followers on the same day, become one line.
  shown.forEach((n) => { const same = (n.kind === "like" || n.kind === "follow") && rows.find((r) => r.kind === n.kind && r.post === n.post && r.read === n.read && (n.kind === "like" || r.created_at.slice(0, 10) === n.created_at.slice(0, 10))); if (same && n.actor) { if (n.actor.name !== same.actor?.name && !same.more.includes(n.actor.name)) same.more.push(n.actor.name); } else rows.push({ ...n, more: [] }); });
  const day = (t: string) => { const d = new Date(t), a = new Date(); a.setHours(0, 0, 0, 0); const k = Math.ceil((+a - +d) / 864e5); return k <= 0 ? "Today" : k === 1 ? "Yesterday" : k < 7 ? "This week" : "Earlier"; }, to = (n: N) => n.kind === "news" ? n.link || "/events" : n.post && (n.kind === "tag" || n.kind === "like" || n.kind === "comment") ? `/community?post=${n.post}` : n.kind === "plus" ? (n.body.includes("in Artist Spotlight!") ? "/discover?tab=spotlight" : "/premium") : n.kind === "group" ? (n.grp ? `/groups?id=${n.grp}` : "/discover") : n.kind === "collab" ? (n.collab ? `/collaborate?id=${n.collab}` : "/collaborate") : n.kind === "live" ? "/live" : n.kind === "mod" ? "/terms" : n.actor ? (n.kind === "follow" ? `/user?id=${n.actor.id}` : "/profile") : n.kind === "idea" ? "/ideas" : "/gigs";
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
      <div className="flex items-center gap-2"><h1 className="mr-auto">Notifications</h1><Link href="/settings" aria-label="Choose what you’re told about" className="press grid h-11 w-11 place-items-center rounded-xl bg-white/10"><SlidersHorizontal size={19} /></Link>{!!list.length && <button className="chip !px-4 !py-2.5" onClick={async () => { if (!confirm("Clear these notifications?")) return; await db!.from("notifications").delete().in("id", list.map((n) => n.id)); load(); }}>Clear all</button>}</div>
      {!!list.length && <div role="group" aria-label="Show" className="snap !gap-2">{["", ...Object.keys(KIND)].map((k) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)} className="chip !px-4 !py-2.5 font-semibold">{k || "All"}</button>)}</div>}
      <Bones note={note} rows={4} />{!!list.length && !rows.length && <p className="py-8 text-center text-slate-400">Nothing here.</p>}
      {["Today", "Yesterday", "This week", "Earlier"].map((d) => { const l = rows.filter((n) => day(n.created_at) === d); return !!l.length && <section key={d}><h2 className="text-base text-slate-400">{d}</h2><ul>{l.map((n) => { const Icon = icons[n.kind] ?? Crown; return <li key={n.id}><Link href={to(n)} className={`flex items-center gap-3.5 border-b border-line py-3.5 ${n.read ? "" : bell ? `note-${bell}` : ""}`}><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${n.read ? "bg-white/[.06] text-slate-300" : "bg-purple text-white"}`}><Icon size={20} /></span><span className="min-w-0 flex-1 break-words leading-snug">{n.actor && <b className="mr-1">{n.actor.name}{n.more.length === 1 ? ` and ${n.more[0]}` : n.more.length ? ` and ${n.more.length} others` : ""}</b>}{words(n)}<small className="block text-slate-400">{new Date(n.created_at).toLocaleString("en-GB", d === "Today" || d === "Yesterday" ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></span>{!n.read && <span aria-label="New" className="h-2.5 w-2.5 shrink-0 rounded-full bg-purple" />}</Link></li>; })}</ul></section>; })}
    </main>
  );
}
