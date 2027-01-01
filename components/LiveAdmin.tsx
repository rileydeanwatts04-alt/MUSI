"use client";
import { useCallback, useEffect, useState } from "react";
import Reason, { type Case } from "./Reason";
import Badges from "./Badges";
import BadgePicker from "./BadgePicker";
import { db } from "@/lib/supabase";

type User = { id: string; name: string; role: string; banned_until: string | null; created_at: string; badges: string[] };
type Report = { id: string; post: string; reason: string; posts: { body: string; profiles: { name: string } | null } | null };
type Entry = { id: string; kind: Case["kind"]; reason: string; until: string | null; created_at: string; post: string | null; actor: { name: string } | null; target: { name: string } | null };
const DID = { remove: "removed a post by", restore: "put back a post by", ban: "banned", unban: "lifted the ban on" };
export default function LiveAdmin({ founder = false }: { founder?: boolean }) {
  const [email, setEmail] = useState("");
  const admin = async (make: boolean) => { const { data, error } = await db!.rpc("set_admin", { member_email: email, make }); setNote(error ? error.message : String(data)); load(); };
  const [item, setItem] = useState<Case | null>(null), [log, setLog] = useState<Entry[]>([]);
  const [pick, setPick] = useState("");
  const [users, setUsers] = useState<User[]>([]), [reports, setReports] = useState<Report[]>([]), [q, setQ] = useState(""), [note, setNote] = useState("");
  const load = useCallback(async () => {
    if (!db) return;
    setUsers(((await db.from("profiles").select("id,name,role,banned_until,created_at,badges").order("created_at", { ascending: false })).data as User[]) ?? []);
    setReports(((await db.from("reports").select("id,post,reason,posts(body,profiles!posts_author_fkey(name))").eq("done", false)).data as unknown as Report[]) ?? []);
    setLog(((await db.from("moderation_log").select("id,kind,reason,until,created_at,post,actor:profiles!moderation_log_actor_fkey(name),target:profiles!moderation_log_target_fkey(name)").order("created_at", { ascending: false }).limit(50)).data as unknown as Entry[]) ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!db) return null;
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await p; setNote(error ? error.message : "Done."); load(); };
  const set = (u: User, role: string, until: string | null) => { if (confirm(`Change ${u.name}?`)) run(db!.rpc("moderate_user", { target: u.id, new_role: role, until })); };
  return (
    <section className="glass space-y-3 p-5"><h2 className="text-lg font-semibold">Registered users ({users.length})</h2>
      {founder && <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); admin(true); }}><input type="email" required aria-label="Admin email" placeholder="Email of new admin" value={email} onChange={(e) => setEmail(e.target.value)} className="min-w-0 flex-1 basis-60 rounded-lg bg-line px-3 py-2" /><button className="chip !bg-purple">Make admin</button><button type="button" className="chip" onClick={() => admin(false)}>Remove admin</button></form>}
      <input aria-label="Search users" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-lg bg-line px-3 py-2" /><p role="status" className="text-purple empty:hidden">{note}</p>
      {users.filter((u) => u.name.toLowerCase().includes(q.toLowerCase())).map((u) => { const banned = !!u.banned_until && new Date(u.banned_until) > new Date(); return (
        <div key={u.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-line/40 p-3"><span className="mr-auto flex max-sm:w-full flex-wrap items-center gap-2"><b>{u.name}</b><Badges list={u.badges} role={u.role} />{banned && <span className="rounded-full bg-red-500/20 px-2 py-1 text-[11px] font-semibold leading-none text-red-300">Banned</span>}<small className="text-slate-400">Joined {new Date(u.created_at).toLocaleDateString()}</small></span>
          {u.role !== "founder" && <>{founder && <button className="chip" onClick={() => set(u, u.role === "admin" ? "member" : "admin", u.banned_until)}>{u.role === "admin" ? "Remove admin" : "Make admin"}</button>}
            {(founder || u.role !== "admin") && <button className={`chip ${banned ? "" : "!bg-red-700"}`} onClick={() => setItem({ kind: banned ? "unban" : "ban", id: u.id, name: u.name })}>{banned ? "Lift ban" : "Ban"}</button>}</>}
          <button className="chip" aria-expanded={pick === u.id} onClick={() => setPick(pick === u.id ? "" : u.id)}>Badges ({u.badges.length})</button>
          {pick === u.id && <BadgePicker list={u.badges} onChange={(list) => run(db!.rpc("set_badges", { target: u.id, list }))} />}</div>); })}
      <h3 className="font-semibold">Reports ({reports.length})</h3>
      {reports.map((r) => <div key={r.id} className="flex flex-wrap gap-2"><span className="mr-auto">“{r.posts?.body}” · {r.reason}</span>
        <button className="chip !bg-red-700" onClick={() => setItem({ kind: "remove", id: r.post, name: r.posts?.profiles?.name ?? "this member" })}>Remove post</button>
        <button className="chip" onClick={() => run(db!.from("reports").update({ done: true }).eq("id", r.id))}>Dismiss</button></div>)}
      <h3 className="font-semibold">Moderation history</h3>
      {!log.length && <p className="text-slate-400">No removals or bans yet.</p>}
      <ul className="max-h-72 space-y-2 overflow-y-auto">{log.map((x) => <li key={x.id} className="flex items-start gap-2 rounded-xl bg-line/60 px-3 py-2"><p className="mr-auto min-w-0 break-words"><b>{x.actor?.name ?? "An admin"}</b> {DID[x.kind]} <b>{x.target?.name}</b>{x.kind === "ban" && x.until && (new Date(x.until).getFullYear() > 2900 ? " for good" : ` until ${new Date(x.until).toLocaleDateString()}`)}: {x.reason}<small className="block text-slate-400">{new Date(x.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small></p>{x.kind === "remove" && x.post && <button className="chip shrink-0" onClick={() => setItem({ kind: "restore", id: x.post!, name: x.target?.name ?? "this member" })}>Put back</button>}</li>)}</ul>
      {item && <Reason item={item} onClose={(done) => { setItem(null); if (done) { setNote("Done."); load(); } }} />}
    </section>
  );
}
