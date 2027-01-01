"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";

type Gig = { id: string; title: string; venue: string; town: string; starts_at: string; status: string };
type Msg = { id: string; email: string; subject: string; message: string; status: string };
export default function SiteAdmin() {
  const [gigs, setGigs] = useState<Gig[]>([]), [msgs, setMsgs] = useState<Msg[]>([]), [tags, setTags] = useState(""), [news, setNews] = useState(""), [note, setNote] = useState("");
  const load = useCallback(async () => {
    if (!db) return;
    setGigs(((await db.from("gigs").select("id,title,venue,town,starts_at,status").gte("starts_at", new Date(Date.now() - 864e5).toISOString()).order("starts_at").limit(300)).data as Gig[]) ?? []);
    setMsgs(((await db.from("support_requests").select().order("created_at", { ascending: false }).limit(50)).data as Msg[]) ?? []);
    const c = (await db.from("app_config").select()).data ?? [];
    setNews(c.find((x) => x.key === "announcement")?.value ?? ""); setTags(c.find((x) => x.key === "hashtags")?.value ?? "");
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!db) return null;
  const run = async (q: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await q; setNote(error ? error.message : "Saved."); load(); };
  const field = "min-w-0 flex-1 basis-60 rounded-lg bg-line px-3 py-2";
  return (
    <>
      <p role="status" className="text-purple empty:hidden">{note}</p>
      <section className="glass space-y-3 p-5"><h2 className="text-lg font-semibold">Gig approvals</h2>{gigs.map((g) => <div key={g.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-line/40 p-3"><span className="mr-auto min-w-0 break-words max-sm:w-full">{g.title} · {g.venue}, {g.town} · {new Date(g.starts_at).toLocaleDateString()} · {g.status}</span>
        {["approved", "rejected"].map((s) => <button key={s} className="chip" onClick={() => run(db!.from("gigs").update({ status: s }).eq("id", g.id))}>{s === "approved" ? "Approve" : "Reject"}</button>)}<button className="chip !bg-red-700" onClick={() => { if (confirm("Remove this listing and its tickets?")) run(db!.from("gigs").delete().eq("id", g.id)); }}>Remove</button></div>)}{!gigs.length && <p>No gigs yet.</p>}</section>
      <section className="glass space-y-3 p-5"><h2 className="text-lg font-semibold">Site settings (founder)</h2>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(db!.from("app_config").upsert({ key: "announcement", value: news.trim() })); }}><input aria-label="Announcement" maxLength={300} placeholder="Announcement shown to everyone (leave empty for none)" value={news} onChange={(e) => setNews(e.target.value)} className={field} /><button className="chip">Publish</button></form>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(db!.from("app_config").upsert({ key: "hashtags", value: tags })); }}><input aria-label="Trending hashtags" placeholder="Hashtags, separated by commas" value={tags} onChange={(e) => setTags(e.target.value)} className={field} /><button className="chip">Save</button></form></section>
    </>
  );
}
