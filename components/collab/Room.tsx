"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { openShared } from "@/lib/shared";
import { db } from "@/lib/supabase";

export type Version = { id: string; note: string; created_at: string; profiles: { name: string } | null };
type Message = { id: string; author: string; body: string; created_at: string; profiles: { name: string } | null };
const when = (t: string) => new Date(t).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
export const versionsOf = async (id: string) => { const { data, error } = await db!.from("collab_versions").select("id,note,created_at,profiles(name)").eq("collab", id).order("created_at", { ascending: false }).limit(50); if (error) throw new Error(error.message); return data as unknown as Version[]; };

export function Versions({ list, collab, base, onNote }: { list: Version[]; collab: string; base?: string; onNote: (t: string) => void }) {
  const router = useRouter(), [busy, setBusy] = useState("");
  const open = async (v: Version) => {
    setBusy(v.id); onNote("");
    try { const { data, error } = await db!.from("collab_versions").select("project").eq("id", v.id).single(); if (error) throw new Error(error.message); router.push(`/studio?id=${await openShared(data.project, { collab, base: v.id })}`); }
    catch (e) { onNote((e as Error).message); } setBusy("");
  };
  if (!list.length) return <p className="text-slate-400">No versions saved yet.</p>;
  return <ul className="max-h-72 space-y-2 overflow-y-auto">{list.map((v, i) => <li key={v.id} className="flex items-center gap-3 rounded-xl bg-line/60 px-3 py-2"><div className="mr-auto min-w-0"><p className="truncate font-semibold">{v.note || (i === list.length - 1 ? "First version" : "Saved")}</p><p className="text-xs text-slate-400">{v.profiles?.name ?? "A past member"} · {when(v.created_at)}{base === v.id && " · open now"}</p></div><button disabled={!!busy} className="chip shrink-0" onClick={() => open(v)}>{busy === v.id ? "Opening…" : "Open"}</button></li>)}</ul>;
}

export function Chat({ collab, title }: { collab: string; title: string }) {
  const [list, setList] = useState<Message[]>([]), [me, setMe] = useState(""), [text, setText] = useState(""), [story, setStory] = useState(false), [note, setNote] = useState("");
  const load = useCallback(async () => { setMe((await db!.auth.getSession()).data.session?.user.id ?? ""); const { data, error } = await db!.from("collab_messages").select("id,author,body,created_at,profiles(name)").eq("collab", collab).order("created_at", { ascending: false }).limit(60); if (error) setNote(error.message); else setList((data as unknown as Message[]).reverse()); }, [collab]);
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 6000); return () => clearInterval(t); }, [load]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); const body = text.trim(); if (!body) return; setText("");
    const { error } = await db!.from("collab_messages").insert({ collab, body }); if (error) { setText(body); return setNote(error.message); }
    if (story) { const { error: e2 } = await db!.from("posts").insert({ kind: "story", body: `From the “${title}” collab: ${body}` }); setNote(e2 ? e2.message : "Also shared to Community."); setStory(false); } else setNote(""); load();
  };
  return <div className="space-y-3"><div className="flex max-h-72 flex-col-reverse overflow-y-auto"><div className="space-y-2">{list.map((m) => <div key={m.id} className={`flex items-start gap-2 ${m.author === me ? "flex-row-reverse text-right" : ""}`}><p title={when(m.created_at)} className={`max-w-[85%] break-words rounded-2xl px-3 py-2 ${m.author === me ? "bg-purple" : "bg-line"}`}>{m.author !== me && <b className="block text-xs text-purple">{m.profiles?.name}</b>}{m.body}</p>{m.author === me && <button aria-label="Delete message" className="self-center text-slate-500" onClick={async () => { const { error } = await db!.from("collab_messages").delete().eq("id", m.id); if (error) setNote(error.message); load(); }}><Trash2 size={13} /></button>}</div>)}{!list.length && <p className="text-slate-400">Say hello and share what you’re working on.</p>}</div></div>
    <form onSubmit={send} className="space-y-2"><div className="flex gap-2"><input aria-label="Message" maxLength={500} placeholder="Message the group" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 rounded-full bg-line px-4" /><button className="rounded-full bg-purple px-4 font-semibold">Send</button></div><label className="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" checked={story} onChange={(e) => setStory(e.target.checked)} />Also share this to Community</label></form><p aria-live="polite" className="text-purple empty:hidden">{note}</p></div>;
}
