"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
const WHY = ["Harassment or hate", "Spam or scams", "Sexual or violent content", "Someone might be in danger", "Stolen music or images", "Someone asked for help"];
// Admins say why before going into a group they aren't in. Members see the reason, never the private note.
export default function Enter({ id, name, onClose }: { id: string; name: string; onClose: (inside: boolean) => void }) {
  const [why, setWhy] = useState(""), [more, setMore] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  return <div role="dialog" aria-modal aria-label={`Go into ${name}`} className="fixed inset-0 z-[95] grid place-items-center overflow-y-auto bg-black/70 p-4"><form className="glass w-full max-w-md space-y-4 p-6" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const { error } = await db!.rpc("staff_enter", { g: id, reason: why, private_note: more }); setBusy(false); if (error) setNote(error.message); else onClose(true); }}>
    <h2 className="break-words text-xl font-bold">Go into {name}</h2>
    <p className="text-slate-300">Members will see that you’re here and the reason you pick. You can read and send messages, delete messages and remove people. It ends when you leave, or after 24 hours.</p>
    <fieldset><legend className="mb-2 font-semibold">What’s the problem?</legend><div className="flex flex-wrap gap-2">{WHY.map((w) => <button key={w} type="button" aria-pressed={why === w} onClick={() => setWhy(w)} className={`chip !py-2 ${why === w ? "!bg-purple" : ""}`}>{w}</button>)}</div></fieldset>
    <label className="block font-semibold">Note for staff only (optional)<textarea rows={2} maxLength={500} value={more} onChange={(e) => setMore(e.target.value)} placeholder="Members can’t see this" className="mt-1 w-full rounded-xl bg-line px-4 py-3 font-normal" /></label>
    <p role="alert" className="text-red-300 empty:hidden">{note}</p><div className="flex gap-2"><button disabled={busy || !why} className="rounded-full bg-purple px-6 py-2 font-semibold disabled:opacity-40">Go in</button><button type="button" className="chip !px-5" onClick={() => onClose(false)}>Cancel</button></div></form></div>;
}
