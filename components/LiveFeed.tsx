"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";

type Row = { id: string; author: string; body: string; profiles: { name: string } | null; likes: { author: string }[]; comments: { id: string; body: string; profiles: { name: string } | null }[] };
export default function LiveFeed({ tag = "" }: { tag?: string }) {
  const [rows, setRows] = useState<Row[]>([]), [me, setMe] = useState(""), [text, setText] = useState(""), [note, setNote] = useState("Loading…");
  const load = useCallback(async () => {
    if (!db) return;
    const { data, error } = await db.from("posts").select("id,author,body,profiles!posts_author_fkey(name),likes(author),comments(id,body,profiles(name))").eq("removed", false).order("created_at", { ascending: false }).limit(50);
    setRows((data as unknown as Row[]) ?? []); setNote(error ? error.message : data?.length ? "" : "No posts yet. Be the first!");
    setMe((await db.auth.getUser()).data.user?.id ?? "");
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  if (!db) return null;
  const run = async (q: PromiseLike<{ error: { message: string } | null }>, ok = "") => { const { error } = await q; await load(); setNote(error ? error.message : ok); };
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Everyone’s posts</h2>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { run(db!.from("posts").insert({ body: text.trim() }), "Posted."); setText(""); } }}>
        <input aria-label="Post to everyone" maxLength={1000} placeholder="Share with everyone" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-line px-3 py-2" /><button className="chip !bg-purple">Post</button></form>
      <p aria-live="polite" className="text-purple">{note}</p>
      {rows.filter((p) => !tag || p.body.toLowerCase().includes(`#${tag.toLowerCase()}`)).map((p) => { const liked = p.likes.some((l) => l.author === me); return (
        <article key={p.id} className="glass space-y-2 p-4"><b>{p.profiles?.name}</b><p>{p.body}</p>
          <div className="flex gap-2"><button className="chip" aria-pressed={liked} onClick={() => run(liked ? db!.from("likes").delete().match({ post: p.id, author: me }) : db!.from("likes").insert({ post: p.id }))}>{liked ? "♥" : "♡"} {p.likes.length}</button>
            {p.author === me ? <button className="chip" onClick={() => run(db!.from("posts").delete().eq("id", p.id))}>Delete</button> : <button className="chip" onClick={() => run(db!.from("reports").insert({ post: p.id, reason: "Breaks the rules" }), "Reported.")}>Report</button>}</div>
          {p.comments.map((c) => <p key={c.id} className="text-slate-300"><b>{c.profiles?.name}</b> {c.body}</p>)}
          <form onSubmit={(e) => { e.preventDefault(); const input = e.currentTarget.elements[0] as HTMLInputElement; if (input.value.trim()) { run(db!.from("comments").insert({ post: p.id, body: input.value.trim() })); input.value = ""; } }}><input aria-label="Comment" maxLength={500} placeholder="Add a comment…" className="w-full bg-transparent" /></form>
        </article>); })}
    </section>
  );
}
