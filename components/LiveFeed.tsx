"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { squareImage } from "@/lib/image";

type Row = { id: string; author: string; body: string; image: string; created_at: string; profiles: { name: string } | null; likes: { author: string }[]; comments: { id: string; body: string; profiles: { name: string } | null }[] };
export default function LiveFeed({ tag = "", mine = false }: { tag?: string; mine?: boolean }) {
  const [rows, setRows] = useState<Row[]>([]), [me, setMe] = useState(""), [text, setText] = useState(""), [image, setImage] = useState(""), [note, setNote] = useState("Loading posts…"), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    if (!db) return;
    const user = (await db.auth.getSession()).data.session?.user;
    if (!user) return setNote("Sign in to see and share posts.");
    setMe(user.id);
    const { data, error } = await db.from("posts").select("id,author,body,image,created_at,profiles!posts_author_fkey(name),likes(author),comments(id,body,profiles(name))").eq("removed", false).order("created_at", { ascending: false }).limit(50);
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
  const shown = rows.filter((p) => (!mine || p.author === me) && (!tag || p.body.toLowerCase().includes(`#${tag.toLowerCase()}`)));
  return (
    <section className="space-y-3">
      <form onSubmit={share} className="glass space-y-2 p-4">
        <textarea aria-label="New post" maxLength={1000} placeholder="Share something with everyone…" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-lg bg-line px-3 py-2" />
        {image && <img src={image} alt="Preview" className="w-40 rounded-lg" />}
        <div className="flex justify-between"><label className="chip cursor-pointer">Add photo<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { setImage(await squareImage(f, 640)); } catch { setNote("Try a JPG or PNG picture."); } }} /></label><button disabled={busy} className="chip !bg-purple !px-5">{busy ? "Posting…" : "Post"}</button></div></form>
      <p aria-live="polite" className="text-purple">{note}</p>
      {shown.map((p) => { const liked = p.likes.some((l) => l.author === me); return (
        <article key={p.id} className="glass space-y-2 p-4"><p><b>{p.profiles?.name}</b> <small className="text-slate-400">{new Date(p.created_at).toLocaleString()}</small></p><p className="whitespace-pre-wrap">{p.body}</p>
          {p.image && <img src={p.image} alt="Post photo" className="w-full rounded-xl" />}
          <div className="flex gap-2"><button className="chip" aria-pressed={liked} onClick={() => run(liked ? db!.from("likes").delete().match({ post: p.id, author: me }) : db!.from("likes").insert({ post: p.id }))}>{liked ? "♥" : "♡"} {p.likes.length}</button>
            {p.author === me ? <button className="chip" onClick={() => run(db!.from("posts").delete().eq("id", p.id))}>Delete</button> : <button className="chip" onClick={async () => { if (await run(db!.from("reports").insert({ post: p.id, reason: "Breaks the rules" }))) setNote("Reported to the admins."); }}>Report</button>}</div>
          {p.comments.map((c) => <p key={c.id} className="text-slate-300"><b>{c.profiles?.name}</b> {c.body}</p>)}
          <form onSubmit={(e) => { e.preventDefault(); const input = e.currentTarget.elements[0] as HTMLInputElement; if (input.value.trim()) { run(db!.from("comments").insert({ post: p.id, body: input.value.trim() })); input.value = ""; } }}><input aria-label="Comment" maxLength={500} placeholder="Add a comment and press Enter" className="w-full rounded-lg bg-line px-3 py-1" /></form>
        </article>); })}
    </section>
  );
}
