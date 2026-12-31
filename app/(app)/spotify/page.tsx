"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import Card from "@/components/spotify/Card";
import { db } from "@/lib/supabase";
import { addSpotify, FIELDS, findSpotify, useSpotify, type Pick, type Ref } from "@/lib/spotify";
const TABS = [["", "All"], ["artist", "Artists"], ["track", "Songs"], ["album", "Albums"], ["playlist", "Playlists"]];
export default function Spotify() {
  const [me, setMe] = useState<string | null>(null), [mine, setMine] = useState<Pick[] | null>(null), [others, setOthers] = useState<Pick[]>([]), [text, setText] = useState(""), [tab, setTab] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const id = (await db!.auth.getSession()).data.session?.user.id ?? ""; setMe(id); if (!id) return;
    const [a, b] = await Promise.all([db!.from("spotify_picks").select(FIELDS).eq("member", id).order("created_at", { ascending: false }), db!.from("spotify_picks").select(`${FIELDS},profiles(name)`).neq("member", id).order("created_at", { ascending: false }).limit(12)]);
    if (a.error) setNote(`Couldn’t load your list: ${a.error.message}`); setMine((a.data ?? []) as Pick[]); setOthers((b.data ?? []) as unknown as Pick[]);
  }, []);
  useEffect(() => { load(); }, [load]);
  const link = findSpotify(text), short = /spotify\.link|spotify\.app\.link/i.test(text), words = text.trim();
  const add = async (r: Ref) => { setBusy(true); setNote("Adding…"); const d = await addSpotify(r); await load(); setBusy(false); setNote(d.error ?? `${d.title} is on your list and your profile.`); return !d.error; };
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); if (!words) return;
    if (link) { if (await add(link)) setText(""); return; }
    if (short || /^https?:|spotify\.com/i.test(words)) return setNote(short ? "That’s a short link. Open it, then copy the full link from Spotify." : "Use a link to a Spotify song, album, artist or playlist.");
    window.open(`https://open.spotify.com/search/${encodeURIComponent(words)}`, "_blank", "noopener"); setNote("Spotify is open. Find what you want, press Share, then Copy link, and paste it here.");
  };
  const change = async (q: PromiseLike<{ error: { message: string } | null }>, done: string) => { setBusy(true); const { error } = await q; await load(); setBusy(false); setNote(error?.message ?? done); };
  const have = new Set(mine?.map((x) => x.kind + x.spotify_id)), shown = mine?.filter((x) => !tab || x.kind === tab) ?? [];
  if (me === "") return <main className="mx-auto max-w-xl space-y-3 p-6 text-center"><h1 className="text-3xl font-bold">Spotify</h1><p>Sign in to add your favourite artists and songs.</p><Link href="/login" className="chip mx-auto w-fit !bg-purple">Sign in</Link></main>;
  return <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6"><div><h1 className="text-3xl font-bold">Spotify</h1><p className="mt-1 text-slate-300">Listen to Spotify inside Musi, and show people the artists you love.</p></div>
    <form onSubmit={go} className="glass space-y-3 p-5"><label htmlFor="sp" className="font-semibold">Search, or paste a Spotify link</label>
      <div className="flex flex-wrap gap-2"><input id="sp" value={text} maxLength={400} onChange={(e) => { setText(e.target.value); setNote(""); }} placeholder="An artist, song, album or playlist" className="min-w-0 flex-1 basis-60 rounded-xl bg-line px-4 py-2.5" />
        <button disabled={busy || !words} className="flex items-center gap-2 rounded-full bg-purple px-6 py-2.5 font-semibold disabled:opacity-50">{link ? <Plus size={18} /> : <Search size={18} />}{link ? "Add" : "Find on Spotify"}</button>{link && <button type="button" className="chip !px-5" onClick={() => useSpotify.getState().play(link)}>Listen first</button>}</div>
      <p role="status" className="text-purple empty:hidden">{note}</p>
      <p className="text-sm text-slate-400">For whole songs you need Spotify Premium and to be signed in to Spotify in this browser. Otherwise you’ll hear a short preview, and “Open in Spotify” plays the rest.</p></form>
    <section className="space-y-3"><div className="flex flex-wrap items-center gap-2"><h2 className="mr-auto text-xl font-semibold">Your list</h2>{!!mine?.length && TABS.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={`chip !px-4 !py-1.5 ${tab === k ? "!bg-purple" : ""}`}>{l}</button>)}</div>
      {mine === null ? <p role="status">Loading…</p> : shown.length ? <ul className="grid gap-3 sm:grid-cols-2">{shown.map((p) => <Card key={p.id} p={p} busy={busy} onDrop={() => change(db!.from("spotify_picks").delete().eq("id", p.id), `${p.title} removed.`)} onMine={() => change(db!.rpc("my_spotify", { pick: p.id, on_: !p.mine }), p.mine ? "No longer shown as your own music." : "Your own music now shows at the top of your profile.")} />)}</ul> : <p className="text-slate-400">{tab ? "None of these yet." : "Nothing here yet. Add your first artist above."}</p>}</section>
    {!!others.length && <section className="space-y-3"><h2 className="text-xl font-semibold">What other members added</h2><ul className="grid gap-3 sm:grid-cols-2">{others.map((p) => <Card key={p.id} p={p} busy={busy} by={<Link href={`/user?id=${p.member}`} className="underline">{p.profiles?.name ?? "Member"}</Link>} onAdd={have.has(p.kind + p.spotify_id) ? undefined : () => add({ kind: p.kind, id: p.spotify_id })} />)}</ul></section>}
  </main>;
}
