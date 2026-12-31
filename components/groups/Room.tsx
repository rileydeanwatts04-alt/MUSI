"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Headphones, MoreHorizontal } from "lucide-react";
import Badges from "@/components/Badges";
import Report, { type Flag } from "@/components/Report";
import { db } from "@/lib/supabase";
import { songUrl } from "@/lib/audio";
import { stickerIn } from "@/lib/premium";
import StickerPicker, { Sticker } from "@/components/premium/Sticker";

type Group = { id: string; owner: string; kind: string; name: string; about: string; topic: string };
type Member = { member: string; role: string; profiles: { name: string; badges: string[]; role: string } | null };
type Message = { id: string; author: string; body: string; created_at: string; profiles: { name: string; badges: string[]; role: string; plus: string; bubble: string } | null };
type State = { now: string; at: string | null; audio: string | null; words: string | null; by: string | null };
const time = (t: string) => new Date(t).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" });

// Everyone hears the same moment of the song. The server's clock is used, because computers' clocks differ.
function Party({ state, skew, canStop, onStop }: { state: State; skew: number; canStop: boolean; onStop: () => void }) {
  const audio = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false), [left, setLeft] = useState(0), [over, setOver] = useState(false), at = new Date(state.at!).getTime();
  useEffect(() => { setOver(false); }, [state.at]);
  useEffect(() => {
    const tick = () => { const a = audio.current, want = (Date.now() + skew - at) / 1000; setLeft(Math.max(0, Math.ceil(-want))); if (!a || !on || want < 0) return; if (a.duration && want >= a.duration) { a.pause(); return setOver(true); } if (Math.abs(a.currentTime - want) > 0.6) a.currentTime = want; if (a.paused) a.play().catch(() => setOn(false)); };
    tick(); const t = setInterval(tick, 500); return () => clearInterval(t);
  }, [on, at, skew]);
  return <section className="flex flex-wrap items-center gap-3 rounded-3xl bg-gradient-to-br from-[#6d28d9] to-[#2e1065] p-4"><Headphones /><div className="mr-auto min-w-40 flex-1"><b>Listening party</b><p className="line-clamp-1 text-white/80">{state.by}: {state.words}</p></div><audio ref={audio} preload="auto" src={songUrl(state.audio!)} />
    {over ? <span>That’s the end.</span> : on ? <span>{left ? `Starting in ${left}…` : "Everyone’s hearing this together"}</span> : <button className="rounded-full bg-white px-5 py-2 font-semibold text-[#4c1d95]" onClick={() => { setOn(true); const a = audio.current; a?.play().then(() => { if (Date.now() + skew < at) a.pause(); }).catch(() => {}); }}>Listen together</button>}{on && !over && <button className="chip !bg-black/30" onClick={() => { audio.current?.pause(); setOn(false); }}>Leave</button>}{canStop && <button className="chip !bg-black/30" onClick={onStop}>End for everyone</button>}</section>;
}
export default function Room({ id }: { id: string }) {
  const router = useRouter(), [g, setG] = useState<Group | null>(null), [me, setMe] = useState(""), [people, setPeople] = useState<Member[]>([]), [list, setList] = useState<Message[]>([]), [text, setText] = useState(""), [note, setNote] = useState("Loading…"), [state, setState] = useState<State | null>(null), [skew, setSkew] = useState(0), [side, setSide] = useState(false), [menu, setMenu] = useState(""), [flag, setFlag] = useState<Flag | null>(null), [q, setQ] = useState(""), [hits, setHits] = useState<{ id: string; name: string }[]>([]), [songs, setSongs] = useState<{ id: string; body: string; profiles: { name: string } | null }[] | null>(null), end = useRef<HTMLDivElement>(null), last = useRef("");
  const start = useCallback(async () => {
    const uid = (await db!.auth.getSession()).data.session?.user.id ?? ""; setMe(uid);
    const [a, b] = await Promise.all([db!.from("groups").select("id,owner,kind,name,about,topic").eq("id", id).maybeSingle(), db!.from("group_members").select("member,role,profiles(name,badges,role)").eq("grp", id).eq("banned", false).order("joined_at").limit(300)]);
    if (!a.data) return setNote("This group is private or has been removed."); setG(a.data as Group); setPeople((b.data ?? []) as unknown as Member[]); setNote((n) => (n === "Loading…" ? "" : n));
  }, [id]);
  const load = useCallback(async () => {
    const sent = Date.now(), [m, s] = await Promise.all([db!.from("group_messages").select("id,author,body,created_at,profiles(name,badges,role,plus,bubble)").eq("grp", id).order("created_at", { ascending: false }).limit(80), db!.rpc("group_state", { g: id })]);
    if (m.data) { const l = (m.data as unknown as Message[]).reverse(); setList(l); const top = l[l.length - 1]?.id ?? ""; if (top && top !== last.current) { last.current = top; db!.from("group_members").update({ last_read: new Date().toISOString() }).eq("grp", id).eq("member", (await db!.auth.getSession()).data.session?.user.id ?? "").then(() => {}); } }
    if (s.data) { setSkew(new Date((s.data as State).now).getTime() - (sent + Date.now()) / 2); setState(s.data as State); }
  }, [id]);
  useEffect(() => { start(); load(); const t = setInterval(() => { if (!document.hidden) load(); }, 4000); return () => clearInterval(t); }, [start, load]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [list.length]);
  const run = async (p: PromiseLike<{ error: { message: string; code?: string } | null }>, done = "") => { const { error } = await p; setNote(error ? (error.code === "23505" ? "Already invited." : error.message) : done); if (!error) { start(); load(); } return !error; };
  if (!g) return <main className="mx-auto max-w-3xl space-y-3 p-6"><p role="status">{note}</p><Link href="/groups" className="text-purple underline">All groups</Link></main>;
  const mine = people.find((p) => p.member === me)?.role, runs = mine === "owner" || mine === "mod";
  if (!mine) return <main className="mx-auto max-w-xl space-y-4 p-6"><Link href="/groups" className="text-slate-400">← All groups</Link><div className="glass space-y-3 p-6"><h1 className="break-words text-2xl font-bold">{g.name}</h1><p className="break-words text-slate-300">{g.about}</p><button className="rounded-full bg-purple px-7 py-2.5 font-semibold" onClick={() => run(db!.rpc("join_group", { g: id }))}>Join</button><p className="text-purple">{note}</p></div></main>;
  const say = async (body: string) => { if (!body.trim()) return; setText(""); if (!(await run(db!.from("group_messages").insert({ grp: id, body: body.trim() })))) setText(body); };
  const find = async (e: React.FormEvent) => { e.preventDefault(); if (!q.trim()) return; const { data } = await db!.from("profiles").select("id,name").ilike("name", `%${q.trim().replace(/[\\%_]/g, "\\$&")}%`).neq("id", me).eq("official", false).limit(8); const l = (data ?? []).filter((x) => !people.some((p) => p.member === x.id)); setHits(l); setNote(l.length ? "" : "No one new with that name."); };
  const pick = async () => { const { data, error } = await db!.from("posts").select("id,body,profiles!posts_author_fkey(name)").neq("audio", "").eq("removed", false).eq("plus_only", false).order("created_at", { ascending: false }).limit(25); if (error) setNote(error.message); else setSongs(data as unknown as typeof songs); };
  return (
    <main className="mx-auto flex h-full max-w-6xl flex-col gap-3 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2"><Link href="/groups" aria-label="All groups" className="chip">←</Link><div className="mr-auto min-w-0"><h1 className="truncate text-xl font-bold">{g.name}</h1><p className="truncate text-xs text-slate-400">{g.kind === "chat" ? "Private chat" : g.topic || "Community"} · {people.length} {people.length === 1 ? "member" : "members"}</p></div>{(g.kind === "chat" || runs) && <button className="chip" onClick={() => (songs ? setSongs(null) : pick())}><Headphones size={15} />Listen together</button>}<button aria-expanded={side} className="chip" onClick={() => setSide(!side)}>Members</button></div>
      <p role="status" className="text-purple empty:hidden">{note}</p>
      {songs && <section className="glass max-h-60 space-y-2 overflow-y-auto p-4"><b>Pick a song from Community</b>{songs.map((s) => <button key={s.id} className="flex w-full items-center gap-2 rounded-xl bg-line px-3 py-2 text-left" onClick={async () => { if (await run(db!.rpc("group_play", { g: id, p: s.id }))) setSongs(null); }}><b className="shrink-0">{s.profiles?.name}</b><span className="truncate text-slate-300">{s.body}</span></button>)}{!songs.length && <p className="text-slate-400">No one has posted a song yet.</p>}</section>}
      {state?.audio && state.at && <Party key={state.at} state={state} skew={skew} canStop={g.kind === "chat" || runs} onStop={() => run(db!.rpc("group_play", { g: id, p: null }))} />}
      <div className="flex min-h-0 flex-1 gap-4">
        <section className={`glass min-h-[360px] min-w-0 flex-1 flex-col p-4 ${side ? "hidden md:flex" : "flex"}`}>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">{list.map((m) => { const own = m.author === me, stick = stickerIn(m.body); return <div key={m.id} className={`relative flex items-end gap-2 ${own ? "flex-row-reverse" : ""}`}><div className={`max-w-[80%] rounded-2xl px-4 py-2 ${stick ? "" : own ? "bg-purple" : "bg-line"} ${m.profiles?.bubble && !stick ? `b-${m.profiles.bubble}` : ""}`}>{!own && <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold"><Link href={`/user?id=${m.author}`}>{m.profiles?.name}</Link><Badges list={m.profiles?.badges ?? []} role={m.profiles?.role} max={1} plus={m.profiles?.plus} /></p>}{stick ? <Sticker id={stick} size={110} /> : <p className="whitespace-pre-wrap break-words">{m.body}</p>}<time className="text-[11px] text-white/60">{time(m.created_at)}</time></div><button aria-label="Message options" className="p-1 text-slate-500" onClick={() => setMenu(menu === m.id ? "" : m.id)}><MoreHorizontal size={16} /></button>
            {menu === m.id && <span className="flex gap-2 text-xs">{(own || runs) && <button className="text-red-400 underline" onClick={() => { setMenu(""); run(db!.from("group_messages").delete().eq("id", m.id)); }}>Delete</button>}{!own && <button className="underline" onClick={() => { setMenu(""); setFlag({ kind: "message", id: m.id, name: `${m.profiles?.name}’s message` }); }}>Report</button>}</span>}</div>; })}{!list.length && <p className="text-slate-400">Nothing here yet. Say hello!</p>}<div ref={end} /></div>
          {state?.audio && <div className="mt-3 flex gap-2">{["🔥", "💜", "😭", "🤯", "👏"].map((x) => <button key={x} aria-label={`React ${x}`} className="chip !px-3 text-lg" onClick={() => say(x)}>{x}</button>)}</div>}
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); say(text); }}><StickerPicker onPick={(s) => say(`[[sticker:${s}]]`)} /><input aria-label="Message" maxLength={1000} placeholder="Message" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 rounded-full bg-line px-5" /><button className="rounded-full bg-purple px-5 font-semibold">Send</button></form></section>
        {side && <aside className="glass w-full space-y-3 overflow-y-auto p-4 md:w-80">{g.about && <p className="break-words text-slate-300">{g.about}</p>}
          {runs && <form onSubmit={find} className="space-y-2"><label className="block text-sm font-semibold">Invite someone<span className="mt-1 flex gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Their name on Musi" className="min-w-0 flex-1 rounded-xl bg-line px-3 font-normal" /><button className="chip">Find</button></span></label>{hits.map((h) => <div key={h.id} className="flex items-center gap-2"><span className="mr-auto truncate">{h.name}</span><button type="button" className="chip !bg-purple" onClick={async () => { if (await run(db!.from("group_invites").insert({ grp: id, person: h.id }), `${h.name} has been invited.`)) setHits(hits.filter((x) => x.id !== h.id)); }}>Invite</button></div>)}</form>}
          <ul className="space-y-2">{people.map((p) => <li key={p.member} className="flex flex-wrap items-center gap-2"><Link href={`/user?id=${p.member}`} className="mr-auto min-w-0 truncate font-semibold">{p.profiles?.name}</Link>{p.role !== "member" && <span className="text-xs text-teal">{p.role === "owner" ? "Owner" : "Helper"}</span>}{mine === "owner" && p.role !== "owner" && <button className="text-xs underline" onClick={() => run(db!.rpc("group_manage", { g: id, who: p.member, act: p.role === "mod" ? "member" : "mod" }))}>{p.role === "mod" ? "Remove as helper" : "Make helper"}</button>}{runs && p.member !== me && p.role !== "owner" && (mine === "owner" || p.role === "member") && <button className="text-xs text-red-400 underline" onClick={() => confirm(`Remove ${p.profiles?.name}? They can’t rejoin.`) && run(db!.rpc("group_manage", { g: id, who: p.member, act: "remove" }))}>Remove</button>}</li>)}</ul>
          <div className="flex flex-wrap gap-3 border-t border-line pt-3 text-sm"><button className="underline" onClick={() => setFlag({ kind: "group", id, name: g.name })}>Report group</button>{mine === "owner" ? <button className="text-red-400 underline" onClick={async () => { if (confirm("Delete this group and every message in it?")) { const { error } = await db!.from("groups").delete().eq("id", id); if (error) setNote(error.message); else router.push("/groups"); } }}>Delete group</button> : <button className="text-red-400 underline" onClick={async () => { if (confirm("Leave this group?")) { const { error } = await db!.from("group_members").delete().match({ grp: id, member: me }); if (error) setNote(error.message); else router.push("/groups"); } }}>Leave</button>}</div></aside>}
      </div>
      {flag && <Report item={flag} onClose={(n) => { setFlag(null); setNote(n); }} />}
    </main>
  );
}
