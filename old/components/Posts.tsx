"use client";
import { useState } from "react";
import { Heart, ImagePlus, Trash2 } from "lucide-react";
import Avatar from "./Avatar";
import { squareImage } from "@/lib/image";
import { useStudio, type Post } from "@/lib/store";

export function NewPost() {
  const set = useStudio((s) => s.set);
  const [text, setText] = useState(""), [image, setImage] = useState(""), [error, setError] = useState("");
  const share = () => {
    if (!text.trim() && !image) return;
    try {
      set({ posts: [{ id: crypto.randomUUID(), text, image, likes: 0 }, ...useStudio.getState().posts] });
      setText(""); setImage(""); setError("");
    } catch { setError("Browser storage is full. Delete an older photo post."); }
  };
  return (
    <form className="space-y-3 rounded-2xl border border-line bg-panel p-4" onSubmit={(e) => { e.preventDefault(); share(); }}>
      {image && <img src={image} alt="Preview" className="mx-auto w-48 rounded-xl" />}
      <input className="w-full rounded-lg bg-line px-3 py-2" placeholder="Write a caption…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex justify-between">
        <label className="flex cursor-pointer items-center gap-2 text-teal"><ImagePlus size={18} />Add photo<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { setImage(await squareImage(f, 720)); setError(""); } catch { setError("Try a JPG or PNG picture."); } }} /></label>
        <button className="rounded-lg bg-purple px-5 py-1.5 font-semibold text-white">Share</button>
      </div>
      {error && <p role="alert" className="text-red-400">{error}</p>}
    </form>
  );
}

export function PostCard({ post }: { post: Post }) {
  const { me, posts, set, liked, comments } = useStudio();
  const [reply, setReply] = useState("");
  const id = post.id ?? post.text, on = liked.includes(id), list = comments[id] ?? [];
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-panel">
      <header className="flex items-center gap-3 p-3"><Avatar src={me.avatar} name={me.name} />
        <div className="mr-auto"><b>{me.name}</b>{me.pronouns && <span className="ml-2 text-xs text-slate-400">{me.pronouns}</span>}</div>
        <button aria-label="Delete post" onClick={() => set({ posts: posts.filter((p) => p !== post) })}><Trash2 size={16} /></button></header>
      {post.image && <img src={post.image} alt={post.text || "Post photo"} className="aspect-square w-full object-cover" onDoubleClick={() => !on && set({ liked: [...liked, id] })} />}
      <div className="space-y-2 p-3">
        <button aria-pressed={on} aria-label="Like" className="flex items-center gap-2" onClick={() => set({ liked: on ? liked.filter((x) => x !== id) : [...liked, id] })}><Heart className={on ? "fill-pink-500 text-pink-500" : ""} />{post.likes + (on ? 1 : 0)}</button>
        {post.text && <p><b>{me.name}</b> {post.text}</p>}
        {list.map((c, i) => <p key={i} className="text-slate-300"><b>{me.name}</b> {c}</p>)}
        <form onSubmit={(e) => { e.preventDefault(); if (reply.trim()) { set({ comments: { ...comments, [id]: [...list, reply] } }); setReply(""); } }}>
          <input className="w-full bg-transparent text-slate-300" placeholder="Add a comment…" value={reply} onChange={(e) => setReply(e.target.value)} /></form>
      </div>
    </article>
  );
}
