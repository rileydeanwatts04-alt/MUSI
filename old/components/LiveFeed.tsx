"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Bookmark, Heart, ImagePlus, MessageCircle, MoreHorizontal, Send } from "lucide-react";
import Avatar from "./Avatar";
import Badges from "./Badges";
import { db } from "@/lib/supabase";
import { squareImage } from "@/lib/image";

type Row = { id: string; author: string; body: string; image: string; created_at: string; profiles: { id: string; name: string; role: string; avatar: string; tags: string[]; badges: string[] } | null; likes: { author: string }[]; comments: { id: string; body: string; author: string; profiles: { name: string; avatar: string; tags: string[] } | null }[] };
export default function LiveFeed({ tag = "", mine = false, following = false, clearFilter = () => {} }: { tag?: string; mine?: boolean; following?: boolean; clearFilter?: () => void }) {
  const [menu, setMenu] = useState(""), [open, setOpen] = useState(""), [saved, setSaved] = useState<string[]>([]), [follows, setFollows] = useState<string[]>([]);
  useEffect(() => { try { setSaved(JSON.parse(localStorage.getItem("musi-saved") || "[]")); } catch {} }, []);
  const save = (id: string) => { const n = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]; setSaved(n); try { localStorage.setItem("musi-saved", JSON.stringify(n)); } catch {} };
  const [rows, setRows] = useState<Row[]>([]), [me, setMe] = useState(""), [text, setText] = useState(""), [image, setImage] = useState(""), [note, setNote] = useState("Loading posts…"), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return;
      const { data: f } = await db!.from("follows").select("followed").eq("follower", session.user.id);
      setFollows((f ?? []).map((x) => x.followed));
    });
  }, []);
  const load = useCallback(async () => {
    if (!db) return;
    const user = (await db.auth.getSession()).data.session?.user;
    if (!user) return setNote("Sign in to see and share posts.");
    setMe(user.id);
    const { data, error } = await db.from("posts").select("id,author,body,image,created_at,profiles!posts_author_fkey(id,name,role,avatar,tags,badges),likes(author),comments(id,body,author,profiles(name,avatar,tags))").eq("removed", false).order("created_at", { ascending: false }).limit(50);
    if (error) return setNote(`Couldn’t load posts: ${error.message}`);
    setRows(data as unknown as Row[]); setNote(data.length ? "" : "No posts yet. Be the first!");
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);
  const run = async (q: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await q; await load(); if (error) setNote(`That didn’t work: ${error.message}`); return !error; };
  const share = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy || (!text.trim() && !image)) return;
    setBusy(true);
    if (await run(db!.from("posts").insert({ body: text.trim() || "📷", image }))) { setText(""); setImage(""); setNote("Posted!"); }
    setBusy(false);
  };
  const shown = rows.filter((p) => (!mine || p.author === me) && (!tag || p.body.toLowerCase().includes(`#${tag.toLowerCase()}`)) && (!following || follows.includes(p.author)));
  return (
    <section className="space-y-3">
      {following && <p className="text-sm text-slate-400">Showing posts from people you follow. <button className="underline" onClick={clearFilter}>Show everything</button></p>}
      <form onSubmit={share} className="rounded-2xl border border-purple/40 bg-[#120c24] p-4">
        <textarea aria-label="New post" rows={2} maxLength={1000} placeholder="Share something with everyone… add #hashtags" value={text} onChange={(e) => setText(e.target.value)} className="w-full resize-none bg-transparent text-base outline-none" />
        {image && <img src={image} alt="Preview" className="mb-2 w-40 rounded-xl" />}
        <div className="flex justify-between border-t border-line pt-3"><label className="flex cursor-pointer items-center gap-2 text-purple"><ImagePlus size={20} />Photo<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { setImage(await squareImage(f, 640)); } catch { setNote("Try a JPG or PNG picture."); } }} /></label><button disabled={busy} className="rounded-full bg-purple px-6 py-1.5 font-semibold">{busy ? "Posting…" : "Post"}</button></div></form>
      <p aria-live="polite" className="text-purple">{note}</p>
      {shown.map((p) => { const liked = p.likes.some((l) => l.author === me), who = p.profiles?.name ?? "Member"; return (
        <article key={p.id} className="overflow-hidden rounded-2xl border border-line bg-[#0f0b1c]">
          <header className="relative flex items-center gap-3 p-4"><Link href={`/profile/${encodeURIComponent(p.profiles?.name ?? "Member")}`}><Avatar src={p.profiles?.avatar || undefined} name={who} className="h-12 w-12" /></Link>
            <div className="mr-auto"><p className="flex flex-wrap items-center gap-1 font-semibold"><Link href={`/profile/${encodeURIComponent(p.profiles?.name ?? "Member")}`} className="hover:underline">{who}</Link><Badges list={p.profiles?.badges} size="h-4 w-4" />{p.profiles?.role !== "member" && <BadgeCheck size={16} className="fill-purple text-black" />}</p><p className="text-xs text-slate-400">{[p.profiles?.tags?.length ? p.profiles.tags.join(" · ") : "", new Date(p.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })].filter(Boolean).join(" — ")}</p></div>
            <button aria-label="Post options" onClick={() => setMenu(menu === p.id ? "" : p.id)}><MoreHorizontal /></button>
            {menu === p.id && <div className="glass absolute right-4 top-14 z-10 p-3">{p.author === me ? <button className="text-red-400" onClick={() => run(db!.from("posts").delete().eq("id", p.id))}>Delete post</button> : <button onClick={async () => { setMenu(""); if (await run(db!.from("reports").insert({ post: p.id, reason: "Breaks the rules" }))) setNote("Reported to the admins."); }}>Report post</button>}</div>}</header>
          {p.image && <img src={p.image} alt="Post photo" className="max-h-[520px] w-full border-y border-line object-cover" />}
          <div className="space-y-2 px-4 pb-4 pt-1">
            {p.body !== "📷" && <p className="whitespace-pre-wrap text-base">{p.body}</p>}
            <div className="flex items-center gap-5 pt-1">
              <button aria-label="Like" aria-pressed={liked} className="flex items-center gap-2" onClick={() => run(liked ? db!.from("likes").delete().match({ post: p.id, author: me }) : db!.from("likes").insert({ post: p.id }))}><Heart className={liked ? "fill-pink-500 text-pink-500" : ""} />{p.likes.length}</button>
              <button aria-label="Comments" className="flex items-center gap-2" onClick={() => setOpen(open === p.id ? "" : p.id)}><MessageCircle />{p.comments.length}</button>
              <button aria-label="Share" onClick={() => navigator.clipboard.writeText(`${who} on Musi: ${p.body}`).then(() => setNote("Copied to share."), () => setNote("Couldn’t copy."))}><Send /></button>
              <button aria-label="Save post" aria-pressed={saved.includes(p.id)} className="ml-auto" onClick={() => save(p.id)}><Bookmark className={saved.includes(p.id) ? "fill-white" : ""} /></button></div>
            {open === p.id && <>{p.comments.map((c) => <p key={c.id} className="flex items-center gap-2 text-slate-300"><Avatar src={c.profiles?.avatar || undefined} name={c.profiles?.name ?? "Member"} className="h-6 w-6 text-xs" /><b className="shrink-0">{c.profiles?.name}</b>{!!c.profiles?.tags?.length && <span className="shrink-0 text-[10px] text-teal">{c.profiles.tags.join(" · ")}</span>}{c.body}</p>)}
              <form onSubmit={(e) => { e.preventDefault(); const input = e.currentTarget.elements[0] as HTMLInputElement; if (input.value.trim()) { run(db!.from("comments").insert({ post: p.id, body: input.value.trim() })); input.value = ""; } }}><input aria-label="Comment" maxLength={500} placeholder="Add a comment and press Enter" className="w-full rounded-full bg-line px-4 py-2" /></form></>}
          </div>
        </article>); })}
    </section>
  );
}
