"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MessagesSquare, Search, Users } from "lucide-react";
import Room from "@/components/groups/Room";
import { db } from "@/lib/supabase";

type Mine = { id: string; kind: string; name: string; about: string; topic: string; members: number; unread: number };
const field = "w-full rounded-xl bg-line px-4 py-2";
function Groups() {
  const id = useSearchParams().get("id"), router = useRouter(), [mine, setMine] = useState<Mine[]>([]), [found, setFound] = useState<Omit<Mine, "kind" | "unread">[]>([]), [invites, setInvites] = useState<{ grp: string; groups: { name: string; kind: string } | null }[]>([]), [q, setQ] = useState(""), [making, setMaking] = useState<"" | "community" | "chat">(""), [note, setNote] = useState("Loading…"), [busy, setBusy] = useState(false);
  const load = useCallback(async (words = "") => {
    if (!db) return; const uid = (await db.auth.getSession()).data.session?.user.id ?? "";
    const [a, b, c] = await Promise.all([db.rpc("my_groups"), db.rpc("find_groups", { q: words }), db.from("group_invites").select("grp,groups(name,kind)").eq("person", uid)]);
    if (a.error || b.error) return setNote(`Couldn’t load groups: ${(a.error ?? b.error)!.message}`); setMine(a.data ?? []); setFound(b.data ?? []); setInvites((c.data ?? []) as unknown as typeof invites); setNote("");
  }, []);
  useEffect(() => { if (id) return; load(); const t = setInterval(() => { if (!document.hidden) load(q); }, 20000); return () => clearInterval(t); }, [id, load]); // eslint-disable-line react-hooks/exhaustive-deps
  if (id) return <Room key={id} id={id} />;
  const join = async (g: string) => { const { error } = await db!.rpc("join_group", { g }); if (error) setNote(error.message); else router.push(`/groups?id=${g}`); };
  const create = async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); const { data, error } = await db!.from("groups").insert({ kind: making, name: String(f.get("name")).trim(), about: String(f.get("about") ?? "").trim(), topic: String(f.get("topic") ?? "").trim() }).select("id").single(); setBusy(false); if (error) setNote(error.code === "42501" ? "You can run up to 20 groups." : error.message); else router.push(`/groups?id=${data.id}`); };
  const row = (g: Mine) => <Link key={g.id} href={`/groups?id=${g.id}`} className="glass flex items-center gap-4 p-4 hover:border-purple"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-purple/25 text-purple">{g.kind === "chat" ? <MessagesSquare size={20} /> : <Users size={20} />}</span><span className="min-w-0 flex-1"><b className="block truncate">{g.name}</b><span className="block truncate text-xs text-slate-400">{[g.topic, `${g.members} ${g.members === 1 ? "member" : "members"}`].filter(Boolean).join(" · ")}</span></span>{!!g.unread && <span className="rounded-full bg-pink-600 px-2 py-0.5 text-xs font-bold">{g.unread > 99 ? "99+" : g.unread}</span>}</Link>;
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h1 className="text-3xl font-bold">Groups</h1><p className="text-slate-300">Join a community, or start a private chat with people you know.</p></div><button className="chip !px-5 !py-2" onClick={() => setMaking("chat")}>New group chat</button><button className="chip !bg-purple !px-5 !py-2" onClick={() => setMaking("community")}>New community</button></div>
      <p role="status" className="text-purple empty:hidden">{note}</p>
      {making && <form key={making} onSubmit={create} className="glass space-y-3 p-5"><h2 className="text-lg font-semibold">{making === "chat" ? "Start a group chat" : "Start a community"}</h2><p className="text-slate-400">{making === "chat" ? "Only people you invite can see it. Up to 50." : "Anyone on Musi can find it and join."}</p><input name="name" required minLength={2} maxLength={60} aria-label="Name" placeholder={making === "chat" ? "Band practice" : "Oxford bedroom producers"} className={field} />{making === "community" && <><input name="topic" maxLength={40} aria-label="Topic" placeholder="Topic or place, like Lo-fi or Leeds" className={field} /><textarea name="about" rows={2} maxLength={500} aria-label="About" placeholder="What’s it for?" className={field} /></>}<div className="flex gap-2"><button disabled={busy} className="rounded-full bg-purple px-6 py-2 font-semibold">Create</button><button type="button" className="chip !px-5" onClick={() => setMaking("")}>Cancel</button></div></form>}
      {!!invites.length && <section className="space-y-3"><h2 className="text-xl font-semibold">Invites</h2>{invites.map((i) => <div key={i.grp} className="glass flex items-center gap-2 p-4"><b className="mr-auto min-w-0 truncate">{i.groups?.name}</b><button className="chip !bg-purple" onClick={() => join(i.grp)}>Join</button><button className="chip" onClick={async () => { const uid = (await db!.auth.getSession()).data.session?.user.id; const { error } = await db!.from("group_invites").delete().match({ grp: i.grp, person: uid }); setNote(error?.message ?? ""); load(q); }}>No thanks</button></div>)}</section>}
      {!!mine.length && <div className="grid items-start gap-6 md:grid-cols-2">{([["chat", "Your chats"], ["community", "Your communities"]] as const).map(([k, n]) => { const l = mine.filter((g) => g.kind === k); return !!l.length && <section key={k} className="space-y-3"><h2 className="text-xl font-semibold">{n}</h2>{l.map(row)}</section>; })}</div>}
      <section className="space-y-3"><form className="flex flex-wrap items-center gap-3" onSubmit={(e) => { e.preventDefault(); load(q); }}><h2 className="mr-auto text-xl font-semibold">Find a community</h2><label className="flex items-center gap-2 rounded-xl bg-line px-3"><Search size={16} className="text-slate-400" /><input aria-label="Search communities" placeholder="Genre, town or name" value={q} onChange={(e) => setQ(e.target.value)} className="bg-transparent outline-none" /></label><button className="chip">Search</button></form>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{found.map((g) => <article key={g.id} className="glass flex flex-col gap-2 p-5"><h3 className="break-words text-lg font-bold">{g.name}</h3><p className="text-xs text-slate-400">{[g.topic, `${g.members} ${g.members === 1 ? "member" : "members"}`].filter(Boolean).join(" · ")}</p>{g.about && <p className="line-clamp-3 break-words text-slate-300">{g.about}</p>}<button className="chip mt-auto w-fit !bg-purple !px-5" onClick={() => join(g.id)}>Join</button></article>)}</div>
        {!found.length && !note && <p className="text-slate-400">{q ? "Nothing matches that yet." : "No other communities yet. Start the first one!"}</p>}</section>
    </main>
  );
}
export default function Page() { return <Suspense><Groups /></Suspense>; }
