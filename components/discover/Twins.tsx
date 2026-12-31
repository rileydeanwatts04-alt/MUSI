"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import Avatar from "@/components/Avatar";
import Badges from "@/components/Badges";
import { PRESETS } from "@/lib/music";
import { db } from "@/lib/supabase";

type Twin = { id: string; name: string; avatar: string; tags: string[]; badges: string[]; role: string; artists: string[]; genres: string[]; score: number };
const GENRES = [...PRESETS.map((p) => p.genre), "Rock", "Pop", "Jazz", "Metal", "Folk", "Classical"];
// Matches people on the artists and genres they love. For finding music friends; it isn't a dating feature.
export default function Twins() {
  const [me, setMe] = useState(""), [artists, setArtists] = useState<string[]>([]), [genres, setGenres] = useState<string[]>([]), [on, setOn] = useState(false), [text, setText] = useState(""), [list, setList] = useState<Twin[] | null>(null), [editing, setEditing] = useState(false), [note, setNote] = useState("Loading…");
  const match = useCallback(async () => { const { data, error } = await db!.rpc("find_twins"); if (error) setNote(error.message); else setList(data as Twin[]); }, []);
  useEffect(() => { (async () => { const uid = (await db!.auth.getSession()).data.session?.user.id ?? "", { data } = await db!.from("profiles").select("artists,genres,twins").eq("id", uid).maybeSingle(); setMe(uid); setNote(""); if (data) { setArtists(data.artists); setGenres(data.genres); setOn(data.twins); setEditing(!data.twins); if (data.twins) match(); } })(); }, [match]);
  const add = () => { const a = text.trim().slice(0, 50); if (a && artists.length < 10 && !artists.some((x) => x.toLowerCase() === a.toLowerCase())) setArtists([...artists, a]); setText(""); };
  const save = async (twins: boolean) => { const all = twins && text.trim() && artists.length < 10 ? [...artists, text.trim().slice(0, 50)] : artists; setText(""); setArtists(all); const { data, error } = await db!.from("profiles").update({ artists: all, genres, twins }).eq("id", me).select("id"); if (error || !data?.length) return setNote(error?.message ?? "Sign in again to save that."); setOn(twins); setEditing(!twins); setNote(twins ? "" : "You’re no longer shown in Music Twins."); if (twins) match(); else setList(null); };
  return (
    <div className="space-y-5">
      <p role="status" className="text-purple empty:hidden">{note}</p>
      {editing ? <section className="glass space-y-4 p-5"><h2 className="text-xl font-semibold">Who do you listen to?</h2><p className="text-slate-300">Add up to 10 artists. We’ll find people who love the same ones, to swap music with or make some.</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}><input aria-label="Artist" placeholder="Artist or band" maxLength={50} value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-line px-4" /><button disabled={artists.length >= 10} className="chip disabled:opacity-40">Add</button></form>
        <div className="flex flex-wrap gap-2">{artists.map((a) => <span key={a} className="chip !bg-purple/40">{a}<button aria-label={`Remove ${a}`} onClick={() => setArtists(artists.filter((x) => x !== a))}><X size={14} /></button></span>)}</div>
        <div className="flex flex-wrap gap-2">{GENRES.map((g) => <button key={g} aria-pressed={genres.includes(g)} onClick={() => setGenres(genres.includes(g) ? genres.filter((x) => x !== g) : [...genres, g].slice(0, 8))} className={`chip ${genres.includes(g) ? "!bg-purple" : ""}`}>{g}</button>)}</div>
        <p className="text-xs text-slate-400">People who match can see your name, photo and the artists you share.</p><div className="flex flex-wrap gap-2"><button disabled={!artists.length && !genres.length && !text.trim()} className="rounded-full bg-purple px-6 py-2.5 font-semibold disabled:opacity-40" onClick={() => save(true)}>Find my twins</button>{on && <button className="chip !px-5" onClick={() => save(false)}>Stop showing me</button>}</div></section>
        : on && <div className="flex flex-wrap items-center gap-2"><p className="mr-auto min-w-0 text-slate-300">{artists.join(", ") || genres.join(", ")}</p><button className="chip" onClick={() => setEditing(true)}>Change my artists</button></div>}
      {list && <div className="grid gap-4 sm:grid-cols-2">{list.map((t) => <article key={t.id} className="glass space-y-3 p-5"><div className="flex items-center gap-3"><Avatar src={t.avatar || undefined} name={t.name} className="h-14 w-14 text-xl" /><div className="mr-auto min-w-0"><p className="flex flex-wrap items-center gap-2"><b className="truncate text-lg">{t.name}</b><Badges list={t.badges} role={t.role} max={1} /></p><p className="text-xs text-slate-400">{t.tags.join(" · ")}</p></div><b className="text-2xl text-purple">{t.score}%</b></div>{!!t.artists.length && <p>You both love <b>{t.artists.join(", ")}</b></p>}{!!t.genres.length && <p className="text-slate-400">{t.genres.join(" · ")}</p>}<Link href={`/user?id=${t.id}`} className="chip w-fit !bg-purple !px-5">See profile</Link></article>)}</div>}
      {list && !list.length && <p className="text-slate-400">No twins yet. As more people add their artists, they’ll show up here.</p>}
    </div>
  );
}
