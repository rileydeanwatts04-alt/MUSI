"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";

type Gig = { id: string; title: string; venue: string; town: string; starts_at: string; status: string };
type Msg = { id: string; email: string; subject: string; message: string; status: string };
export default function SiteAdmin() {
  const [gigs, setGigs] = useState<Gig[]>([]), [msgs, setMsgs] = useState<Msg[]>([]), [site, setSite] = useState(""), [tags, setTags] = useState(""), [note, setNote] = useState("");
  const load = useCallback(async () => {
    if (!db) return;
    setGigs(((await db.from("gigs").select("id,title,venue,town,starts_at,status").order("starts_at")).data as Gig[]) ?? []);
    setMsgs(((await db.from("support_requests").select().order("created_at", { ascending: false }).limit(50)).data as Msg[]) ?? []);
    const c = (await db.from("app_config").select()).data ?? [];
    setSite(c.find((x) => x.key === "site_url")?.value ?? ""); setTags(c.find((x) => x.key === "hashtags")?.value ?? "");
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!db) return null;
  const run = async (q: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await q; setNote(error ? error.message : "Saved."); load(); };
  const field = "min-w-0 flex-1 rounded-lg bg-line px-3 py-2";
  return (
    <>
      <p className="text-purple">{note}</p>
      <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Gig approvals</h2>{gigs.map((g) => <div key={g.id} className="flex flex-wrap gap-2"><span className="mr-auto">{g.title} · {g.venue}, {g.town} · {new Date(g.starts_at).toLocaleDateString()} · {g.status}</span>
        {["approved", "rejected"].map((s) => <button key={s} className="chip" onClick={() => run(db!.from("gigs").update({ status: s }).eq("id", g.id))}>{s === "approved" ? "Approve" : "Reject"}</button>)}<button className="chip !bg-red-700" onClick={() => { if (confirm("Remove this listing and its tickets?")) run(db!.from("gigs").delete().eq("id", g.id)); }}>Remove</button></div>)}{!gigs.length && <p>No gigs yet.</p>}</section>
      <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Support requests</h2>{msgs.map((m) => <div key={m.id} className="border-t border-line pt-2"><p><b>{m.subject}</b> · {m.email}</p><p className="whitespace-pre-wrap">{m.message}</p>
        <select aria-label="Status" value={m.status} onChange={(e) => run(db!.from("support_requests").update({ status: e.target.value }).eq("id", m.id))} className="rounded bg-line">{["open", "in progress", "resolved"].map((s) => <option key={s}>{s}</option>)}</select></div>)}{!msgs.length && <p>No messages.</p>}</section>
      <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Site settings (founder)</h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (site && !site.startsWith("https://")) return setNote("The address must start with https://"); run(db!.from("app_config").upsert({ key: "site_url", value: site.trim() })); }}><input aria-label="Live website address" placeholder="Live website address (https://…)" value={site} onChange={(e) => setSite(e.target.value)} className={field} /><button className="chip">Save</button></form>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(db!.from("app_config").upsert({ key: "hashtags", value: tags })); }}><input aria-label="Trending hashtags" placeholder="Hashtags, separated by commas" value={tags} onChange={(e) => setTags(e.target.value)} className={field} /><button className="chip">Save</button></form></section>
    </>
  );
}
