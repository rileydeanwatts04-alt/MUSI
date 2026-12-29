"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Pause, Play, SkipForward, TrendingUp } from "lucide-react";
import Avatar from "./Avatar";
import LiveFeed from "./LiveFeed";
import { pause, preview } from "@/lib/engine";
import { db } from "@/lib/supabase";

const songs = [["Disconnected", "#A855F7", 96], ["Night Drive", "#22D3EE", 112], ["Afterglow", "#E879F9", 104]] as const;
const box = "rounded-2xl border border-line bg-[#0f0b1c] p-4";
export default function CommunityLive({ tag, clear }: { tag: string; clear: () => void }) {
  const [members, setMembers] = useState<{ id: string; name: string; role: string }[]>([]), [tags, setTags] = useState<[string, number][]>([]);
  const [song, setSong] = useState(0), [playing, setPlaying] = useState(false), [picked, setPicked] = useState("");
  useEffect(() => {
    db!.from("profiles").select("id,name,role").order("created_at", { ascending: false }).limit(12).then(({ data }) => setMembers(data ?? []));
    db!.from("posts").select("body").eq("removed", false).order("created_at", { ascending: false }).limit(200).then(({ data }) => {
      const count: Record<string, number> = {};
      data?.forEach((p) => new Set(p.body.toLowerCase().match(/#[\p{L}\p{N}_]+/gu) ?? []).forEach((t) => (count[t as string] = (count[t as string] ?? 0) + 1)));
      setTags(Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 5));
    });
    return pause;
  }, []);
  const play = (i: number) => { setSong(i); setPlaying(true); preview(songs[i][1], songs[i][2]); };
  const active = picked || tag;
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-5 lg:flex-row">
      <section className="min-w-0 flex-1 space-y-4">
        <div className="flex gap-5 overflow-x-auto pb-1 text-center text-xs">{members.map((m) => <div key={m.id} className="shrink-0"><div className="rounded-full border-2 border-purple p-1 shadow-lg shadow-purple/40"><Avatar name={m.name} className="h-16 w-16 text-xl" /></div><p className="mt-1 w-20 truncate">{m.name}</p></div>)}</div>
        {active && <p className="text-lg">{active.startsWith("#") ? active : `#${active}`} <button className="chip inline-flex" onClick={() => { setPicked(""); clear(); }}>Show all</button></p>}
        <LiveFeed tag={active.replace("#", "")} />
      </section>
      <aside className="space-y-4 lg:sticky lg:top-4 lg:w-80 lg:self-start">
        <div className={box}><h2 className="mb-3 text-lg font-semibold">New on Musi</h2>{members.slice(0, 4).map((m) => <div key={m.id} className="mb-3 flex items-center gap-3"><Avatar name={m.name} /><div><p>{m.name}</p><p className="text-xs capitalize text-slate-400">{m.role}</p></div></div>)}</div>
        <div className={box}><h2 className="mb-3 text-lg font-semibold">Trending on Musi</h2>{tags.map(([t, n]) => <button key={t} onClick={() => setPicked(t)} className="mb-3 flex w-full items-center gap-4 text-left"><TrendingUp className="text-purple" /><span>{t}<small className="block text-slate-400">{n} {n === 1 ? "post" : "posts"}</small></span></button>)}{!tags.length && <p className="text-slate-400">Add a #hashtag to a post to start a trend.</p>}</div>
        <div className={`${box} flex items-center gap-3`}><div className="h-14 w-14 rounded-lg bg-cover" style={{ backgroundImage: "url(/art/purple.jpg)" }} /><div className="mr-auto"><p>{songs[song][0]}</p><p className="text-xs text-slate-400">Musi demo beat</p></div>
          <button aria-label={playing ? "Pause" : "Play"} onClick={() => { if (playing) { pause(); setPlaying(false); } else play(song); }}>{playing ? <Pause /> : <Play />}</button><button aria-label="Next song" onClick={() => play((song + 1) % songs.length)}><SkipForward /></button></div>
        <Link href="/support" className="block text-center text-xs text-slate-400 underline">Help and support</Link>
      </aside>
    </main>
  );
}
