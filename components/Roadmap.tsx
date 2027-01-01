"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { db } from "@/lib/supabase";
type R = { id: string; title: string; kind: string; due: string | null; done: boolean };
const KINDS = ["Single", "EP", "Album", "Video", "Gig", "Collab"];
// What an artist has coming up, on their profile.
export default function Roadmap({ who, mine }: { who: string; mine: boolean }) {
  const [list, setList] = useState<R[]>([]), [adding, setAdding] = useState(false), [note, setNote] = useState("");
  const load = useCallback(async () => { const { data } = await db!.from("releases").select("id,title,kind,due,done").eq("owner", who).order("done").order("due", { nullsFirst: false }).limit(30); setList(data ?? []); }, [who]);
  useEffect(() => { load(); }, [load]);
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await p; setNote(error?.message ?? ""); load(); return !error; };
  if (!mine && !list.length) return null;
  return <section className="space-y-3 rounded-[24px] border border-white/[.07] bg-[#15111e] p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Coming up</h2>{mine && <button className="chip" onClick={() => setAdding(!adding)}>{adding ? "Cancel" : "Add"}</button>}</div>
    {adding && <form className="flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); if (await run(db!.from("releases").insert({ title: String(f.get("title")).trim(), kind: String(f.get("kind")), due: String(f.get("due")) || null }))) setAdding(false); }}><input name="title" required maxLength={80} aria-label="Title" placeholder="What’s coming?" className="min-w-40 flex-1 rounded-xl bg-line px-3" /><select name="kind" aria-label="Type" className="rounded-xl bg-line px-2">{KINDS.map((k) => <option key={k}>{k}</option>)}</select><input name="due" type="date" aria-label="Date" className="rounded-xl bg-line px-2" /><button className="chip !bg-purple">Save</button></form>}
    {list.map((r) => <div key={r.id} className="flex items-center gap-3"><span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${r.done ? "bg-teal text-black" : "border-2 border-purple"}`}>{r.done && <Check size={14} strokeWidth={3} />}</span><p className="mr-auto min-w-0 break-words"><b>{r.title}</b><span className="block text-xs text-slate-400">{r.kind}{r.done ? " · Out now" : r.due ? ` · ${new Date(`${r.due}T12:00:00`).toLocaleDateString([], { dateStyle: "medium" })}` : ""}</span></p>{mine && <><button className="text-xs underline" onClick={() => run(db!.from("releases").update({ done: !r.done }).eq("id", r.id))}>{r.done ? "Not yet" : "It’s out"}</button><button aria-label={`Delete ${r.title}`} onClick={() => run(db!.from("releases").delete().eq("id", r.id))}><Trash2 size={15} /></button></>}</div>)}
    {!list.length && <p className="text-slate-400">Tell people what you’ve got coming.</p>}<p role="status" className="text-purple empty:hidden">{note}</p></section>;
}
