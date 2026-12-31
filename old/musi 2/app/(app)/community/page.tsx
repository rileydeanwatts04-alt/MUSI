"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, MessageCircle, Play, Share2, Shuffle, Square } from "lucide-react";
import Wave from "@/components/Wave";
import { pause, preview } from "@/lib/engine";
import { useStudio } from "@/lib/store";

const feed = [
  { id: "luna", who: "Luna Sage", text: "New track in the works. Took this in a more atmospheric direction.", color: "#E879F9", bpm: 100, likes: 128 },
  { id: "kavee", who: "KAVEE", text: "Late night vibes. Dark bass, heavy subs.", color: "#22D3EE", bpm: 140, likes: 96 },
];
const card = "rounded-xl border border-line bg-panel p-4";
const action = "flex items-center gap-1 text-slate-300 hover:text-white";

export default function Community() {
  const s = useStudio(), router = useRouter();
  const [text, setText] = useState(""), [open, setOpen] = useState(""), [reply, setReply] = useState(""), [note, setNote] = useState(""), [follows, setFollows] = useState<string[]>([]);
  useEffect(() => pause, []);
  return (
    <main className="flex flex-col gap-5 p-6 xl:flex-row">
      <section className="flex-1 space-y-4">
        <h1 className="text-2xl font-bold">Community Feed</h1>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { s.set({ posts: [{ text, likes: 0 }, ...s.posts] }); setText(""); } }}>
          <input className="flex-1 rounded-lg bg-panel px-3 py-2" placeholder="What are you working on?" value={text} onChange={(e) => setText(e.target.value)} /><button className="rounded-lg bg-purple px-4">Post</button></form>
        {s.posts.map((p, i) => <article key={i} className={card}><b>You</b><p>{p.text}</p></article>)}
        <p aria-live="polite" className="text-teal">{note}</p>
        {feed.map((p) => { const liked = s.liked.includes(p.id), comments = s.comments[p.id] ?? []; return (
          <article key={p.id} className={`${card} space-y-3`}>
            <div><b>{p.who}</b> <small className="text-slate-500">sample post</small><p>{p.text}</p></div>
            <div className="flex items-center gap-3 rounded-xl border border-line bg-bg p-3"><img src={`/art/${p.id === "luna" ? "pink" : "ocean"}.jpg`} alt="" className="hidden h-24 w-32 rounded-lg object-cover sm:block" />
              <button aria-label={`Play ${p.who}`} onClick={() => preview(p.color, p.bpm)} className="rounded-full bg-purple p-3"><Play size={16} /></button>
              <button aria-label="Stop" onClick={pause} className="rounded-full bg-line p-3"><Square size={16} /></button>
              <Wave color={p.color} seed={p.bpm % 5 + 1} className="h-14 flex-1" />
            </div>
            <div className="flex flex-wrap gap-5">
              <button className={action} aria-pressed={liked} onClick={() => s.set({ liked: liked ? s.liked.filter((x) => x !== p.id) : [...s.liked, p.id] })}><Heart size={18} className={liked ? "fill-purple text-purple" : ""} />{p.likes + (liked ? 1 : 0)}</button>
              <button className={action} aria-label="Comments" onClick={() => { setOpen(open === p.id ? "" : p.id); setReply(""); }}><MessageCircle size={18} />{comments.length}</button>
              <button className={action} onClick={() => navigator.clipboard.writeText(`${p.who} on Musi: ${p.text}`).then(() => setNote("Copied to share."), () => setNote("Couldn’t copy."))}><Share2 size={18} />Share</button>
              <button className="ml-auto flex items-center gap-2 rounded-lg border border-teal px-3 py-1 text-teal" onClick={() => router.push(`/studio/${s.startFrom(`${p.who} remix`, p.bpm, { name: p.who, kind: "Loop", color: p.color })}`)}><Shuffle size={16} />Remix this</button>
            </div>
            {open === p.id && <form onSubmit={(e) => { e.preventDefault(); if (reply.trim()) { s.set({ comments: { ...s.comments, [p.id]: [...comments, reply] } }); setReply(""); } }}>
              {comments.map((c, i) => <p key={i}><b>You</b> {c}</p>)}<input className="w-full rounded-lg bg-line px-3 py-2" placeholder="Add a comment and press Enter" value={reply} onChange={(e) => setReply(e.target.value)} /></form>}
          </article>); })}
      </section>
      <aside className="space-y-4 xl:w-72">
        <div className={card}><h2 className="mb-2 font-semibold">Trending Artists</h2>{["Orion", "Nova Kid", "ELISE"].map((n) => <div key={n} className="mb-2 flex justify-between">{n}<button className="rounded bg-purple px-3 py-1" onClick={() => setFollows(follows.includes(n) ? follows.filter((x) => x !== n) : [...follows, n])}>{follows.includes(n) ? "Following" : "Follow"}</button></div>)}</div>
        <div className={card}><h2 className="mb-2 font-semibold">Popular Genres</h2>{["Hip Hop", "Electronic", "R&B", "Indie"].map((g) => <p key={g}>{g}</p>)}</div>
        <div className={card}><h2 className="mb-2 font-semibold">Challenges</h2><p>Soundscape Challenge: make a track using only found sounds.</p><button className="mt-2 rounded-lg bg-teal px-3 py-1 text-black" onClick={() => router.push(`/studio/${s.newProject()}`)}>Start a challenge project</button></div>
      </aside>
    </main>
  );
}
