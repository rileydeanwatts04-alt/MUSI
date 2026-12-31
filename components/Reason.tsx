"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
export type Case = { kind: "remove" | "restore" | "ban" | "unban"; id: string; name: string };
const WHY = ["Harassment or hate", "Spam or scams", "Stolen music or images", "Sexual or violent content", "Pretending to be someone else"];
const TITLE = { remove: "Remove post by", restore: "Put back post by", ban: "Ban", unban: "Lift ban on" };
// Every removal and ban needs a reason. The person affected can read it, and it is kept in the admin history.
export default function Reason({ item, onClose }: { item: Case; onClose: (done: boolean) => void }) {
  const [why, setWhy] = useState(""), [days, setDays] = useState(7), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); const { error } = item.kind === "ban" || item.kind === "unban" ? await db!.rpc("ban_user", { who: item.id, days: item.kind === "ban" ? days : null, why }) : await db!.rpc("moderate_post", { p: item.id, hide: item.kind === "remove", why }); setBusy(false); if (error) setNote(error.message); else onClose(true); };
  return (
    <div role="dialog" aria-modal aria-label={`${TITLE[item.kind]} ${item.name}`} className="fixed inset-0 z-[95] grid place-items-center bg-black/70 p-4"><form onSubmit={go} className="glass w-full max-w-md space-y-4 p-6">
      <h2 className="break-words text-xl font-bold">{TITLE[item.kind]} {item.name}</h2>
      {item.kind === "ban" && <label className="block">How long?<select value={days} onChange={(e) => setDays(+e.target.value)} className="mt-1 w-full rounded-xl bg-line px-3">{[[1, "1 day"], [7, "7 days"], [30, "30 days"], [0, "For good"]].map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>}
      {(item.kind === "ban" || item.kind === "remove") && <div className="flex flex-wrap gap-2">{WHY.map((w) => <button key={w} type="button" aria-pressed={why === w} onClick={() => setWhy(w)} className={`chip ${why === w ? "!bg-purple" : ""}`}>{w}</button>)}</div>}
      <label className="block">Reason<textarea required minLength={3} maxLength={300} rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="They’ll see this" className="mt-1 w-full rounded-xl bg-line px-4 py-3" /></label>
      <p role="alert" className="text-red-300 empty:hidden">{note}</p>
      <div className="flex gap-2"><button disabled={busy || why.trim().length < 3} className={`rounded-full px-6 py-2 font-semibold disabled:opacity-40 ${item.kind === "ban" || item.kind === "remove" ? "bg-red-600" : "bg-purple"}`}>{{ remove: "Remove post", restore: "Put it back", ban: "Ban", unban: "Lift ban" }[item.kind]}</button><button type="button" className="chip !px-5" onClick={() => onClose(false)}>Cancel</button></div></form></div>
  );
}
