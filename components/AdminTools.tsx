"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, CalendarCheck, ChevronRight, Crown, Flag, Globe2, Inbox, Lightbulb, MessagesSquare, ChartColumn, Server, ShieldCheck, UsersRound } from "lucide-react";
import { roleOf, useAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";
// Every admin tool, in the order they show in Settings and in the admin panel.
export const TOOLS = [
  ["stats", "Numbers", "Members, posts and plays", ChartColumn], ["inbox", "Support inbox", "Read and answer emails", Inbox], ["reports", "Reports and safety", "Reports, word filter, Duet", Flag], ["members", "Members", "Verify, badges, bans and admins", UsersRound], ["groups", "Staff and groups", "Staff chat and group visits", MessagesSquare],
  ["gigs", "Gigs and notices", "Approve gigs, post a notice", CalendarCheck], ["ideas", "Member ideas", "Approve what gets built", Lightbulb], ["vision", "musiVISION", "Start and run the show", Globe2], ["account", "Musi account", "Post as Musi", BadgeCheck], ["money", "musi+ and money", "Payments, gifts and merch", Crown], ["app", "App and data", "Updates, backups and bugs", Server],
] as const;
// How many things are waiting in each tool.
export function useWaiting(on: boolean) {
  const [n, setN] = useState<Record<string, number>>({});
  useEffect(() => { if (!on || !db) return; let live = true; const head = { count: "exact", head: true } as const;
    Promise.all([db.from("support_requests").select("id", head).neq("status", "resolved"), db.from("reports").select("id", head).eq("done", false), db.from("gigs").select("id", head).eq("status", "pending"), db.from("ideas").select("id", head).eq("status", "pending"), db.from("flags").select("id", head).eq("done", false), db.rpc("verify_list")]).then(([a, b, c, d, f, v]) => live && setN({ inbox: a.count ?? 0, members: (b.count ?? 0) + (Array.isArray(v.data) ? v.data.length : 0), gigs: c.count ?? 0, ideas: d.count ?? 0, reports: f.count ?? 0 })).catch(() => {}); return () => { live = false; }; }, [on]);
  return n;
}
export const Count = ({ n }: { n?: number }) => n ? <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-pink-600 px-1.5 text-xs font-bold text-white"><span>{n > 99 ? "99+" : n}<span className="sr-only"> waiting</span></span></span> : null;
export function Tiles({ n }: { n: Record<string, number> }) {
  return <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{TOOLS.map(([k, name, what, Icon]) => <Link key={k} href={`/admin?tool=${k}`} className="flex min-h-[4.25rem] items-center gap-3 rounded-2xl bg-line/60 px-4 py-3 hover:bg-line"><Icon size={22} className="shrink-0 text-purple" /><span className="min-w-0 flex-1"><b className="block">{name}</b><span className="block text-sm text-slate-400">{what}</span></span><Count n={n[k]} /><ChevronRight size={18} className="shrink-0 text-slate-500" /></Link>)}</div>;
}
// The panel in Settings. Only admins see it, and the server checks again inside every tool.
export default function AdminTools() {
  const { user, admins } = useAuth(), role = roleOf(user, admins), staff = role === "Founder" || role === "Admin", n = useWaiting(staff); if (!staff) return null;
  return <section className="glass space-y-3 p-4"><h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck className="text-purple" />Admin tools<span className="chip ml-auto">{role}</span></h2><Tiles n={n} /></section>;
}
