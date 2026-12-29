"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bookmark, Heart, MessageCircle, MoreHorizontal, Pause, Play, Plus, Send, SkipForward, SquarePen, TrendingUp } from "lucide-react";
import Badges from "@/components/Badges";
import { db } from "@/lib/supabase";
import LiveFeed from "@/components/LiveFeed";
import Avatar from "@/components/Avatar";
import { NewPost } from "@/components/Posts";
import { pause, preview } from "@/lib/engine";
import { squareImage } from "@/lib/image";
import { useStudio } from "@/lib/store";

type Item = { id: string; who: string; when: string; text: string; image?: string; likes: number; own?: boolean };
const samples: Item[] = [
  { id: "riley", who: "rileywatts", when: "3h ago", text: "late night thoughts... 💜", image: "/art/night.jpg", likes: 928 },
  { id: "kavee", who: "kaveemusic", when: "5h ago", text: "new set tonight", image: "/art/stage.jpg", likes: 412 },
];
const stories = [["lumasage", "purple"], ["kaveemusic", "ocean"], ["eliseofficial", "pink"], ["orion.wav", "teal"], ["novakidbeats", "red"]];
const suggested = [["orion.wav", "12.4K", "teal"], ["novakidbeats", "8.7K", "red"], ["eliseofficial", "6.1K", "pink"], ["midnighthearts", "11.9K", "purple"]];
const songs = [["Disconnected", "#A855F7", 96], ["Night Drive", "#22D3EE", 112], ["Afterglow", "#E879F9", 104]] as const;
const ring = "h-20 w-20 rounded-full border-2 border-purple bg-cover bg-center p-1";
const box = "rounded-2xl border border-line bg-[#0f0b1c]";

export default function Community() {
  const s = useStudio(), router = useRouter();
  const [tag, setTag] = useState("");
  useEffect(() => setTag(new URLSearchParams(location.search).get("tag") ?? ""), []);
  const [compose, setCompose] = useState(false), [view, setView] = useState<{ who: string; src: string } | null>(null);
  const [menu, setMenu] = useState(""), [open, setOpen] = useState(""), [reply, setReply] = useState(""), [note, setNote] = useState("");
  const [song, setSong] = useState(0), [playing, setPlaying] = useState(false);
  useEffect(() => pause, []);
  const name = s.me.name || "You";
  const mine = s.stories.filter((x) => Date.now() - x.at < 864e5);
  const feed: Item[] = [...s.posts.map((p) => ({ id: p.id ?? p.text, who: name, when: "Your post", text: p.text, image: p.image, likes: p.likes, own: true })), ...samples].filter((p) => !s.hidden.includes(p.id) && (!tag || p.text.toLowerCase().includes(`#${tag}`)));
  const report = (p: Item, reason: string) => { s.set({ reports: [{ id: crypto.randomUUID(), postId: p.id, who: p.who, text: p.text, reason }, ...s.reports] }); setMenu(""); setNote("Report sent to the admins."); };
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const play = (i: number) => { setSong(i); setPlaying(true); preview(songs[i][1], songs[i][2]); };
  const addStory = async (f?: File) => {
    if (!f) return;
    try { s.set({ stories: [{ image: await squareImage(f, 720), at: Date.now() }, ...mine].slice(0, 5) }); }
    catch { setNote("That picture couldn’t be saved."); }
  };
  if (db) return (
    <main className="mx-auto max-w-xl space-y-4 p-5"><h1 className="text-3xl font-bold">Community</h1>
      {tag && <p>#{tag} <button className="chip inline-flex" onClick={() => setTag("")}>Show all</button></p>}
      <LiveFeed tag={tag} /></main>
  );
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-5 lg:flex-row">
      <section className="min-w-0 flex-1 space-y-4">
        <div className="flex gap-6 overflow-x-auto pb-1 text-center text-xs">
          <div className="relative shrink-0">
            <button aria-label="View your story" className={`${ring} grid place-items-center`} onClick={() => mine[0] && setView({ who: name, src: mine[0].image })} style={mine[0] && { backgroundImage: `url(${mine[0].image})` }}>{!mine[0] && <Avatar src={s.me.avatar} name={name} className="h-16 w-16" />}</button>
            <label className="absolute right-0 top-14 cursor-pointer rounded-full bg-purple p-1"><Plus size={14} /><input aria-label="Add to your story" type="file" accept="image/*" className="sr-only" onChange={(e) => { addStory(e.target.files?.[0]); e.target.value = ""; }} /></label>
            <p className="mt-1">Your Story</p>
          </div>
          {stories.map(([n, art]) => <button key={n} className="shrink-0" onClick={() => setView({ who: n, src: `/art/${art}.jpg` })}><div className={ring} style={{ backgroundImage: `url(/art/${art}.jpg)` }} /><p className="mt-1">{n}</p></button>)}
        </div>
        <button className="flex items-center gap-2 rounded-xl bg-purple px-4 py-2 font-semibold" onClick={() => setCompose(!compose)}><SquarePen size={16} />New post</button>
        {compose && <NewPost />}
        <p aria-live="polite" className="text-purple">{note}</p>
        {tag && <p className="text-lg">#{tag} <button className="chip inline-flex" onClick={() => setTag("")}>Show all</button></p>}
        <LiveFeed tag={tag} />
        {feed.map((p) => { const liked = s.liked.includes(p.id), saved = s.saved.includes(p.id), list = s.comments[p.id] ?? []; return (
          <article key={p.id} className={`${box} overflow-hidden`}>
            <header className="relative flex items-center gap-3 p-4"><Avatar src={p.own ? s.me.avatar : undefined} name={p.who} className="h-12 w-12" />
              <div className="mr-auto"><p className="flex items-center gap-1 font-semibold">{p.who}{!p.own && <BadgeCheck size={16} className="fill-purple text-black" />}<Badges who={p.own ? "me" : p.who} size="h-7 w-7" /></p><p className="text-xs text-slate-400">{p.when}{!p.own && " · sample"}</p></div>
              <button aria-label="Post options" onClick={() => setMenu(menu === p.id ? "" : p.id)}><MoreHorizontal /></button>
              {menu === p.id && <div className="glass absolute right-4 top-14 z-10 p-2">{p.own
                ? <button className="text-red-400" onClick={() => s.set({ posts: s.posts.filter((x) => (x.id ?? x.text) !== p.id) })}>Delete post</button>
                : <button onClick={() => router.push(`/studio/${s.startFrom(`${p.who} remix`, 100, { name: p.who, kind: "Loop", color: "#A855F7" })}`)}>Remix in Studio</button>}
                <div className="mt-2 flex flex-col items-start gap-1 border-t border-line pt-2">{["Harassment or hate", "Spam", "Stolen music or images", "Other rule break"].map((x) => <button key={x} onClick={() => report(p, x)}>Report: {x}</button>)}</div></div>}
            </header>
            {p.image && <img src={p.image} alt={p.text || "Post photo"} className="max-h-[520px] w-full border-y border-line object-cover" onDoubleClick={() => !liked && s.set({ liked: [...s.liked, p.id] })} />}
            <div className="space-y-2 p-4">
              <div className="flex items-center gap-5">
                <button aria-label="Like" aria-pressed={liked} className="flex items-center gap-2" onClick={() => s.set({ liked: flip(s.liked, p.id) })}><Heart className={liked ? "fill-pink-500 text-pink-500" : ""} />{p.likes + (liked ? 1 : 0)}</button>
                <button aria-label="Comments" className="flex items-center gap-2" onClick={() => { setOpen(open === p.id ? "" : p.id); setReply(""); }}><MessageCircle />{list.length}</button>
                <button aria-label="Share" onClick={() => navigator.clipboard.writeText(`${p.who} on Musi: ${p.text}`).then(() => setNote("Copied to share."), () => setNote("Couldn’t copy."))}><Send /></button>
                <button aria-label="Save post" aria-pressed={saved} className="ml-auto" onClick={() => s.set({ saved: flip(s.saved, p.id) })}><Bookmark className={saved ? "fill-white" : ""} /></button>
              </div>
              {p.text && <p><b className="mr-2">{p.who}</b>{p.text}</p>}
              {open === p.id && <form onSubmit={(e) => { e.preventDefault(); if (reply.trim()) { s.set({ comments: { ...s.comments, [p.id]: [...list, reply] } }); setReply(""); } }}>
                {list.map((c, i) => <p key={i}><b className="mr-2">{name}</b>{c}</p>)}<input autoFocus className="mt-2 w-full rounded-lg bg-line px-3 py-2" placeholder="Add a comment and press Enter" value={reply} onChange={(e) => setReply(e.target.value)} /></form>}
            </div>
          </article>); })}
      </section>
      <aside className="space-y-4 lg:sticky lg:top-4 lg:w-80 lg:self-start">
        <div className={`${box} p-4`}><h2 className="mb-3 text-lg font-semibold">Suggested for you</h2>{suggested.map(([n, f, art]) => { const on = s.follows.includes(n); return (
          <div key={n} className="mb-3 flex items-center gap-3"><div className="h-12 w-12 rounded-full bg-cover" style={{ backgroundImage: `url(/art/${art}.jpg)` }} /><div className="mr-auto"><p>{n}</p><p className="text-xs text-slate-400">{f} followers</p></div><button onClick={() => s.set({ follows: flip(s.follows, n) })} className={`rounded-full border border-purple/60 px-4 py-1 ${on ? "bg-purple" : ""}`}>{on ? "Following" : "Follow"}</button></div>); })}</div>
        <div className={`${box} p-4`}><h2 className="mb-3 text-lg font-semibold">Trending on Musi</h2>{[["New Music Friday", "24.7K"], ["#MusiCreators", "12.1K"], ["#IndieMusic", "9.8K"]].map(([t, c]) => <div key={t} className="mb-3 flex items-center gap-4"><TrendingUp className="text-purple" /><div><p>{t}</p><p className="text-xs text-slate-400">{c} posts</p></div></div>)}</div>
        <div className={`${box} flex items-center gap-3 p-3`}><div className="h-14 w-14 rounded-lg bg-cover" style={{ backgroundImage: "url(/art/purple.jpg)" }} /><div className="mr-auto"><p>{songs[song][0]}</p><p className="text-xs text-slate-400">Musi demo beat</p></div>
          <button aria-label={playing ? "Pause" : "Play"} onClick={() => { if (playing) { pause(); setPlaying(false); } else play(song); }}>{playing ? <Pause /> : <Play />}</button>
          <button aria-label="Next song" onClick={() => play((song + 1) % songs.length)}><SkipForward /></button></div>
      </aside>
      {view && <div role="dialog" aria-label={`${view.who}’s story`} className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-6" onClick={() => setView(null)}><div><p className="mb-2 font-semibold">{view.who}</p><img src={view.src} alt="Story" className="max-h-[80vh] rounded-2xl" /><button className="mt-3 rounded-lg bg-purple px-4 py-2">Close</button></div></div>}
    </main>
  );
}
