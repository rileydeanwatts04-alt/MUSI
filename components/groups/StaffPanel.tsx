"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, MessagesSquare, ShieldCheck } from "lucide-react";
import { call, useCall } from "@/lib/explore";
import Enter from "./Enter";
import { db } from "@/lib/supabase";
type G = { id: string; name: string; kind: string; private: boolean; owner: string; members: number };
type V = { id: string; grp: string | null; group_name: string; why: string; note: string; started_at: string; until: string; profiles: { name: string } | null };
const when = (t: string) => new Date(t).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
function Feature() {
  const { data, note, setNote, load } = useCall<{ id: string; name: string; members: number; featured: boolean }[]>("group_picks");
  return <section className="glass space-y-3 p-5"><h2 className="text-lg font-semibold">Featured communities</h2><p className="text-slate-400">These show first on the Groups page. Only open communities can be picked.</p><p role="status" className="text-purple empty:hidden">{note}</p><ul className="max-h-80 space-y-2 overflow-y-auto">{data?.map((g) => <li key={g.id} className="flex items-center gap-3 rounded-2xl bg-line/60 px-4 py-3"><span className="min-w-0 flex-1"><b className="block truncate">{g.name}</b><small className="text-slate-400">{g.members} {g.members === 1 ? "member" : "members"}</small></span><button aria-pressed={g.featured} aria-label={`Feature ${g.name}`} className={`chip shrink-0 !px-4 !py-2 ${g.featured ? "!bg-purple" : ""}`} onClick={async () => { const r = await call("group_feature", { g: g.id, on_: !g.featured }); if (r.error) setNote(r.error); else load(); }}>{g.featured ? "Featured" : "Feature"}</button></li>)}</ul>{data && !data.length && <p className="text-slate-400">No open communities yet.</p>}</section>;
}
export default function StaffPanel() {
  const router = useRouter(), [staff, setStaff] = useState<{ id: string; unread: number } | null>(null), [list, setList] = useState<G[]>([]), [log, setLog] = useState<V[]>([]), [q, setQ] = useState(""), [note, setNote] = useState(""), [open, setOpen] = useState<G | null>(null), [all, setAll] = useState(false);
  const load = useCallback(async (words = "") => {
    const [a, b, c] = await Promise.all([db!.rpc("my_groups"), db!.rpc("staff_groups", { q: words }), db!.from("group_visits").select("id,grp,group_name,why,note,started_at,until,profiles(name)").order("started_at", { ascending: false }).limit(50)]);
    setStaff(((a.data ?? []) as { id: string; kind: string; unread: number }[]).find((x) => x.kind === "staff") ?? null); setList((b.data ?? []) as G[]); setLog((c.data ?? []) as unknown as V[]); setNote(b.error?.message ?? c.error?.message ?? "");
  }, []);
  useEffect(() => { load(); }, [load]);
  return <><Feature /><section className="glass space-y-4 p-5"><h2 className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck className="text-purple" />Staff and group chats</h2>
    {staff && <Link href={`/groups?id=${staff.id}`} className="flex w-fit items-center gap-2 rounded-full bg-purple px-6 py-2.5 font-semibold"><MessagesSquare size={18} />Open staff chat{!!staff.unread && ` (${staff.unread} new)`}</Link>}
    <form className="flex flex-wrap gap-2 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); load(q.trim()); }}><label className="min-w-0 flex-1 basis-60 font-semibold">Help in a group<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Group name or owner" className="mt-1 w-full rounded-xl bg-line px-4 py-2 font-normal" /></label><button className="chip self-end !px-5 !py-2.5">Search</button></form>
    <ul className="max-h-80 space-y-2 overflow-y-auto">{list.map((g) => <li key={g.id} className="flex items-center gap-3 rounded-2xl bg-line/60 px-4 py-3"><span className="min-w-0 flex-1"><b className="flex items-center gap-1.5">{g.private && <Lock size={14} aria-label="Private" className="shrink-0" />}<span className="truncate">{g.name}</span></b><small className="block truncate text-slate-400">{g.kind === "chat" ? "Group chat" : "Community"} · {g.owner} · {g.members} {g.members === 1 ? "member" : "members"}</small></span><button aria-label={`Go into ${g.name}`} className="chip shrink-0 !px-4 !py-2" onClick={() => setOpen(g)}>Go in</button></li>)}{!list.length && !note && <li className="text-slate-400">No groups found.</li>}</ul>
    <div className="space-y-2 border-t border-line pt-4"><h3 className="font-semibold">Staff visits</h3>{log.length ? <ul className="space-y-2">{log.slice(0, all ? 50 : 4).map((v) => <li key={v.id} className="rounded-2xl bg-line/60 px-4 py-3"><b>{v.profiles?.name ?? "Former staff"}</b> went into <b>{v.group_name}</b>: {v.why}{new Date(v.until) > new Date() && <span className="ml-2 text-teal">There now</span>}{v.note && <span className="block break-words text-slate-300">{v.note}</span>}<small className="block text-slate-400">{when(v.started_at)}</small></li>)}</ul> : <p className="text-slate-400">No visits yet. Each one is kept here and can’t be deleted.</p>}{log.length > 4 && !all && <button className="underline" onClick={() => setAll(true)}>Show more</button>}</div>
    <p role="status" className="text-purple empty:hidden">{note}</p>
    {open && <Enter id={open.id} name={open.name} onClose={(inside) => { const id = open.id; setOpen(null); if (inside) router.push(`/groups?id=${id}`); }} />}</section></>;
}
