"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Avatar from "@/components/Avatar";
import { db } from "@/lib/supabase";

type Found = { people: { id: string; name: string; avatar: string; tags: string[] }[]; posts: { id: string; author: string; body: string; profiles: { name: string } | null }[]; gigs: { id: string; title: string; venue: string; town: string; starts_at: string }[] };
const card = "rounded-[24px] border border-white/[.07] bg-[#15111e] p-4 space-y-3";
function Results() {
  const q = (useSearchParams().get("q") ?? "").trim(), [found, setFound] = useState<Found | null>(null), [error, setError] = useState("");
  useEffect(() => {
    if (!db || !q) return setFound(null);
    let live = true; setFound(null); setError("");
    const term = `%${q.replace(/[\\%_]/g, "\\$&")}%`, any = `"${term.replace(/[\\"]/g, "\\$&")}"`;
    Promise.all([
      db.from("profiles").select("id,name,avatar,tags").ilike("name", term).limit(10),
      db.from("posts").select("id,author,body,profiles!posts_author_fkey(name)").eq("removed", false).ilike("body", term).order("created_at", { ascending: false }).limit(10),
      db.from("gigs").select("id,title,venue,town,starts_at").eq("status", "approved").gte("starts_at", new Date().toISOString()).or(`title.ilike.${any},artist.ilike.${any},venue.ilike.${any},town.ilike.${any}`).order("starts_at").limit(10),
    ]).then(([a, b, c]) => { if (!live) return; const bad = a.error ?? b.error ?? c.error; if (bad) setError(bad.message); setFound({ people: a.data ?? [], posts: (b.data ?? []) as unknown as Found["posts"], gigs: c.data ?? [] }); });
    return () => { live = false; };
  }, [q]);
  if (!q) return <p className="text-slate-400">Type a name, hashtag, artist or town in the search bar.</p>;
  if (!found) return <p>Searching…</p>;
  return (
    <>
      {error && <p role="alert" className="text-red-400">Some results couldn’t load: {error}</p>}
      <section className={card}><h2 className="text-lg font-semibold">People</h2>{found.people.map((p) => <Link key={p.id} href={`/user?id=${p.id}`} className="flex items-center gap-3"><Avatar src={p.avatar || undefined} name={p.name} /><span>{p.name}<small className="block text-teal">{p.tags.join(" · ")}</small></span></Link>)}{!found.people.length && <p className="text-slate-400">No people found.</p>}</section>
      <section className={card}><h2 className="text-lg font-semibold">Gigs</h2>{found.gigs.map((g) => <Link key={g.id} href="/gigs" className="block"><b>{g.title}</b> · {g.venue}, {g.town} · {new Date(g.starts_at).toLocaleDateString()}</Link>)}{!found.gigs.length && <p className="text-slate-400">No upcoming gigs found.</p>}</section>
      <section className={card}><h2 className="text-lg font-semibold">Posts</h2>{found.posts.map((p) => <Link key={p.id} href={`/user?id=${p.author}`} className="block break-words"><b className="mr-2">{p.profiles?.name}</b>{p.body}</Link>)}{!found.posts.length && <p className="text-slate-400">No posts found.</p>}</section>
    </>
  );
}
export default function Page() { return <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6"><h1 className="text-3xl font-bold">Search</h1><Suspense><Results /></Suspense></main>; }
