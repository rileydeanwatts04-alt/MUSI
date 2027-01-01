"use client";
import Bones from "@/components/Bones";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AtSign, CalendarHeart, Crown, Heart, Lightbulb, MessageCircle, MessagesSquare, Radio, ShieldAlert, Users, Ticket, UserPlus } from "lucide-react";
import { db } from "@/lib/supabase";
import { usePremium } from "@/lib/premium";

type N = { id: string; kind: "like" | "comment" | "follow" | "gig" | "idea" | "collab" | "live" | "mod" | "group" | "plus" | "tag" | "news"; link?: string; post: string | null; grp: string | null; collab: string | null; body: string; read: boolean; created_at: string; actor: { id: string; name: string } | null };
const icons = { like: Heart, comment: MessageCircle, follow: UserPlus, gig: Ticket, idea: Lightbulb, collab: Users, live: Radio, mod: ShieldAlert, group: MessagesSquare, plus: Crown, tag: AtSign, news: CalendarHeart };
const words = (n: N) => (n.kind === "like" ? "liked your post" : n.kind === "follow" ? "started following you" : n.kind === "comment" ? `commented: “${n.body}”` : n.body);
export default function Notifications() {
  const bell = usePremium((s) => s.style?.bell), [list, setList] = useState<N[]>([]), [note, setNote] = useState("Loading…");
  const load = useCallback(async () => {
    if (!db) return;
    const { data, error } = await db.from("notifications").select("id,kind,link,post,collab,grp,body,read,created_at,actor:profiles!notifications_actor_fkey(id,name)").order("created_at", { ascending: false }).limit(50);
    if (error) return setNote(error.message);
    setList(data as unknown as N[]); setNote(data.length ? "" : "Nothing yet. Likes, comments, new followers and gig decisions appear here.");
    if (data.some((n) => !n.read)) { await db.from("notifications").update({ read: true }).eq("read", false); dispatchEvent(new Event("musi-read")); }
  }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <main className="mx-auto max-w-2xl p-4 sm:p-6">
      <div className="flex items-center justify-between"><h1 className="text-3xl font-bold">Notifications</h1>{!!list.length && <button className="chip" onClick={async () => { await db!.from("notifications").delete().in("id", list.map((n) => n.id)); load(); }}>Clear all</button>}</div>
      <Bones note={note} rows={4} />
      {list.map((n) => { const Icon = icons[n.kind] ?? Crown; return (
        <Link key={n.id} href={n.kind === "news" ? n.link || "/events" : n.post && (n.kind === "tag" || n.kind === "like" || n.kind === "comment") ? `/community?post=${n.post}` : n.kind === "plus" ? (n.body.includes("in Artist Spotlight!") ? "/discover?tab=spotlight" : "/premium") : n.kind === "group" ? (n.grp ? `/groups?id=${n.grp}` : "/discover") : n.kind === "collab" ? (n.collab ? `/collaborate?id=${n.collab}` : "/collaborate") : n.kind === "live" ? "/live" : n.kind === "mod" ? "/terms" : n.actor ? (n.kind === "follow" ? `/user?id=${n.actor.id}` : "/profile") : n.kind === "idea" ? "/ideas" : "/gigs"} className={`flex items-start gap-4 border-b border-line py-4 ${n.read ? "text-slate-300" : `${bell ? `note-${bell}` : ""}`}`}><Icon size={20} className={`mt-0.5 shrink-0 ${n.read ? "text-slate-500" : "text-purple"}`} /><span className="min-w-0 break-words">{n.actor && <b className="mr-1">{n.actor.name}</b>}{words(n)}<small className="block text-slate-400">{new Date(n.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small></span></Link>); })}
    </main>
  );
}
