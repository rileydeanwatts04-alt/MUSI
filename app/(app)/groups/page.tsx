"use client";
import Bones from "@/components/Bones";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, MessagesSquare, Search, ShieldCheck, Users } from "lucide-react";
import { useCall } from "@/lib/explore";
import { Score } from "@/components/sig/Score";
import Room from "@/components/groups/Room";
import { db } from "@/lib/supabase";

type Mine = { id: string; kind: string; name: string; about: string; topic: string; members: number; unread: number };
type Pick = { id: string; name: string; about: string; topic: string; members: number; featured: boolean };
function Featured({ join }: { join: (g: string) => void }) {
  const { data } = useCall<Pick[]>("group_picks"), list = data?.filter((g) => g.featured).slice(0, 4) ?? []; if (!list.length) return null;
  return <section className="space-y-3"><h2 className="text-xl font-semibold">Picked by Musi</h2><div className="grid gap-3 sm:grid-cols-2">{list.map((g) => <article key={g.id} className="flex overflow-hidden rounded-2xl bg-[#130c20]"><Score id={g.id} className="w-28 shrink-0 self-stretch sm:w-40" /><div className="flex min-w-0 flex-1 flex-col gap-2 p-5"><h3 className="break-words text-xl font-bold">{g.name}</h3>{g.about && <p className="line-clamp-2 break-words text-white/85">{g.about}</p>}<div className="mt-auto flex items-center gap-3 pt-2"><span className="mr-auto text-sm text-white/80">{g.topic && `${g.topic}, `}{g.members} {g.members === 1 ? "member" : "members"}</span><button className="press rounded-lg bg-white px-5 py-2 font-semibold text-[#07050c]" onClick={() => join(g.id)}>Join</button></div></div></article>)}</div></section>;
}
const field = "w-full rounded-xl bg-line px-4 py-2";
function Groups() {
  const id = useSearchParams().get("id"), router = useRouter(), [mine, setMine] = useState<Mine[]>([]), [found, setFound] = useState<Omit<Mine, "kind" | "unread">[]>([]), [invites, setInvites] = useState<{ grp: string; groups: { name: string; kind: string } | null }[]>([]), [q, setQ] = useState(""), [making, setMaking] = useState<"" | "community" | "chat">(""), [note, setNote] = useState("Loading…"), [busy, setBusy] = useState(false);
  const load = useCallback(async (words = "") => {
    if (!db) return; const uid = (await db.auth.getSession()).data.session?.user.id ?? "";
    const [a, b, c] = await Promise.all([db.rpc("my_groups"), db.rpc("find_groups", { q: words }), db.from("group_invites").select("grp,groups(name,kind)").eq("person", uid)]);
    if (a.error || b.error) return setNote(`Couldn’t load groups: ${(a.error ?? b.error)!.message}`); setMine(a.data ?? []); setFound(b.data ?? []); setInvites((c.data ?? []) as unknown as typeof invites); setNote("");
  }, []);
  useEffect(() => { if (id) return; load(); const t = setInterval(() => { if (!document.hidden) load(q); }, 20000); return () => clearInterval(t); }, [id, load]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (id) return; const t = setTimeout(() => load(q), 300); return () => clearTimeout(t); }, [q, id, load]);
  if (id) return <Room key={id} id={id} />;
  const join = async (g: string) => { const { error } = await db!.rpc("join_group", { g }); if (error) setNote(error.message); else router.push(`/groups?id=${g}`); };
  const create = async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget), hidden = f.get("private") === "yes"; setBusy(true); const { data, error } = await db!.from("groups").insert({ kind: making, private: hidden, name: String(f.get("name")).trim(), about: String(f.get("about") ?? "").trim(), topic: String(f.get("topic") ?? "").trim() }).select("id").single(); setBusy(false); if (error) setNote(error.code === "42501" ? "You can run up to 20 groups." : error.message); else router.push(`/groups?id=${data.id}`); };
  const row = (g: Mine) => <Link key={g.id} href={`/groups?id=${g.id}`} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-white/5">{g.kind === "staff" ? <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-white/10"><ShieldCheck size={20} /></span> : <Score id={g.id} className="h-12 w-12 shrink-0 rounded-lg" />}<span className="min-w-0 flex-1"><b className="block truncate">{g.name}</b><span className="block truncate text-xs text-slate-400">{[g.topic, `${g.members} ${g.members === 1 ? "member" : "members"}`].filter(Boolean).join(" · ")}</span></span>{!!g.unread && <span className="rounded-full bg-pink-600 px-2 py-0.5 text-xs font-bold">{g.unread > 99 ? "99+" : g.unread}</span>}</Link>;
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="space-y-4"><div className="flex items-center gap-2"><h1 className="mr-auto">Groups</h1><button className="chip !px-4 !py-2.5" onClick={() => setMaking("chat")}>New chat</button><button className="press rounded-xl bg-purple px-4 py-2.5 font-semibold" onClick={() => setMaking("community")}>New community</button></div>
        <form role="search" className="line-in md:max-w-xl" onSubmit={(e) => { e.preventDefault(); load(q); }}><Search size={18} className="shrink-0 text-slate-400" /><input type="search" aria-label="Search groups" placeholder="Search communities…" value={q} onChange={(e) => setQ(e.target.value)} className="!min-h-[46px]" /></form></div>
      <Bones note={note} className="text-purple" />
      {making && <form key={making} onSubmit={create} className="glass space-y-3 p-5"><h2 className="text-lg font-semibold">{making === "chat" ? "Start a group chat" : "Start a community"}</h2><p className="text-slate-400">{making === "chat" ? "Up to 50 people." : "For a genre, a town or anything musical."}</p><input name="name" required minLength={2} maxLength={60} aria-label="Name" placeholder={making === "chat" ? "Band practice" : "Oxford bedroom producers"} className={field} />{making === "community" && <><input name="topic" maxLength={40} aria-label="Topic" placeholder="Topic or place, like Lo-fi or Leeds" className={field} /><textarea name="about" rows={2} maxLength={500} aria-label="About" placeholder="What’s it for?" className={field} /></>}<fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 font-semibold">Who can join?</legend>{([["yes", "Private", "Only people you invite can find it or join."], ["no", "Open", "Anyone on Musi can find it and join."]] as const).map(([v, n, about]) => <label key={v} className="flex cursor-pointer items-start gap-3 rounded-xl bg-line p-3"><input type="radio" name="private" value={v} defaultChecked={(making === "chat") === (v === "yes")} className="mt-1" /><span><b className="flex items-center gap-1.5">{v === "yes" && <Lock size={14} />}{n}</b><span className="block text-sm text-slate-400">{about}</span></span></label>)}</fieldset><p className="text-sm text-slate-400">Musi staff only come into a group to deal with a problem, and you’ll always see when they do.</p><div className="flex gap-2"><button disabled={busy} className="rounded-lg bg-purple px-6 py-2 font-semibold">Create</button><button type="button" className="chip !px-5" onClick={() => setMaking("")}>Cancel</button></div></form>}
      {!!invites.length && <section className="space-y-3"><h2 className="text-xl font-semibold">Invites</h2>{invites.map((i) => <div key={i.grp} className="glass flex items-center gap-2 p-4"><b className="mr-auto min-w-0 truncate">{i.groups?.name}</b><button className="chip !bg-purple" onClick={() => join(i.grp)}>Join</button><button className="chip" onClick={async () => { const uid = (await db!.auth.getSession()).data.session?.user.id; const { error } = await db!.from("group_invites").delete().match({ grp: i.grp, person: uid }); setNote(error?.message ?? ""); load(q); }}>No thanks</button></div>)}</section>}
      {mine.some((g) => g.kind === "staff") && <section className="space-y-3"><h2 className="text-xl font-semibold">Staff</h2>{mine.filter((g) => g.kind === "staff").map(row)}</section>}
      {!!mine.length && <div className="grid items-start gap-6 md:grid-cols-2">{([["chat", "Your chats"], ["community", "Your communities"]] as const).map(([k, n]) => { const l = mine.filter((g) => g.kind === k); return !!l.length && <section key={k} className="space-y-3"><h2 className="text-xl font-semibold">{n}</h2>{l.map(row)}</section>; })}</div>}
      <Featured join={join} />
      <section className="space-y-3"><h2 className="text-xl">{q.trim() ? "Communities that match" : "Communities to join"}</h2>
        <ul>{found.map((g) => <li key={g.id} className="flex items-center gap-3 border-b border-line py-3"><Score id={g.id} className="h-14 w-14 shrink-0 rounded-2xl" /><div className="min-w-0 flex-1"><b className="block truncate text-base">{g.name}</b><p className="truncate text-sm text-slate-400">{g.members} {g.members === 1 ? "member" : "members"}{g.topic && `, ${g.topic}`}</p>{g.about && <p className="line-clamp-1 break-words text-sm text-slate-400">{g.about}</p>}</div><button aria-label={`Join ${g.name}`} className="press shrink-0 rounded-xl bg-purple px-5 py-2.5 font-semibold" onClick={() => join(g.id)}>Join</button></li>)}</ul>
        {!found.length && !note && <p className="text-slate-400">{q ? "Nothing matches that yet." : "No other open groups yet. Start the first one!"}</p>}</section>
    </main>
  );
}
export default function Page() { return <Suspense><Groups /></Suspense>; }
