"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";
import { db } from "@/lib/supabase";

type Idea = { id: string; title: string; details: string; status: string; author: string; created_at: string; profiles: { name: string } | null; idea_votes: { voter: string }[] };
const names: Record<string, string> = { pending: "Waiting for approval", approved: "Approved", building: "Being built", done: "In Musi now", declined: "Not this time" };
const field = "w-full rounded-xl bg-line px-4 py-2";
export default function Ideas() {
  const [list, setList] = useState<Idea[]>([]), [me, setMe] = useState(""), [title, setTitle] = useState(""), [details, setDetails] = useState(""), [note, setNote] = useState("Loading ideas…"), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    if (!db) return;
    setMe((await db.auth.getSession()).data.session?.user.id ?? "");
    const { data, error } = await db.from("ideas").select("id,title,details,status,author,created_at,profiles!ideas_author_fkey(name),idea_votes(voter)").order("created_at", { ascending: false }).limit(200);
    if (error) return setNote(`Couldn’t load ideas: ${error.message}`);
    setList(data as unknown as Idea[]); setNote((n) => (n.startsWith("Loading") ? "" : n));
  }, []);
  useEffect(() => { load(); }, [load]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const { error } = await db!.from("ideas").insert({ title: title.trim(), details: details.trim() });
    setBusy(false);
    if (error) return setNote(error.code === "42501" ? "You already have 5 ideas waiting. Try again once an admin has looked at them." : error.message);
    setTitle(""); setDetails(""); setNote("Sent! An admin will take a look, and you’ll get a notification."); load();
  };
  const vote = async (i: Idea) => {
    const on = i.idea_votes.some((v) => v.voter === me);
    const { error } = on ? await db!.from("idea_votes").delete().match({ idea: i.id, voter: me }) : await db!.from("idea_votes").insert({ idea: i.id });
    if (error) setNote(error.message); load();
  };
  // Everyone sees what was picked; you also see your own waiting ideas.
  const shown = list.filter((i) => ["approved", "building", "done"].includes(i.status) || i.author === me).sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || b.idea_votes.length - a.idea_votes.length);
  return (
    <main className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
      <div className="flex items-center gap-4"><img src="/mascot/think.svg" alt="" className="h-20" /><div><h1 className="text-3xl font-bold">Ideas for Musi</h1><p className="text-slate-300">Tell us what to build next, and vote for the ideas you want most.</p></div></div>
      <form onSubmit={send} className="glass space-y-3 p-5">
        <input required minLength={3} maxLength={80} aria-label="Your idea" placeholder="Your idea in a few words" value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
        <textarea rows={3} maxLength={1000} aria-label="More details" placeholder="How would it work? Who is it for?" value={details} onChange={(e) => setDetails(e.target.value)} className={field} />
        <button disabled={busy} className="rounded-full bg-purple px-6 py-2 font-semibold">{busy ? "Sending…" : "Send idea"}</button></form>
      <p aria-live="polite" className="text-purple empty:hidden">{note}</p>
      {shown.map((i) => { const on = i.idea_votes.some((v) => v.voter === me), open = ["approved", "building"].includes(i.status); return (
        <article key={i.id} className="glass flex items-start gap-4 p-5">
          <button disabled={!open} aria-pressed={on} aria-label={`Vote for ${i.title}`} onClick={() => vote(i)} className={`flex w-14 shrink-0 flex-col items-center rounded-2xl py-2 font-semibold disabled:opacity-50 ${on ? "bg-purple" : "bg-line"}`}><ChevronUp size={20} />{i.idea_votes.length}</button>
          <div className="min-w-0 flex-1 space-y-1"><h2 className="break-words text-lg font-semibold">{i.title}</h2>{i.details && <p className="whitespace-pre-wrap break-words text-slate-300">{i.details}</p>}<p className="text-xs text-slate-400">{i.profiles?.name} · <span className={i.status === "done" ? "text-teal" : "text-purple"}>{names[i.status]}</span></p></div></article>); })}
      {!shown.length && !note && <p className="text-slate-400">No approved ideas yet. Send the first one!</p>}
    </main>
  );
}
