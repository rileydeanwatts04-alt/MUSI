"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
export type Flag = { kind: "person" | "message" | "group" | "comment" | "live" | "livechat" | "blind" | "dm" | "wall" | "playlist" | "event" | "eventchat" | "market" | "booking" | "club" | "clubpost" | "mission" | "request" | "letter" | "drop" | "venue" | "aftershow" | "linkup" | "vision" | "take" | "singroom" | "riff" | "chain" | "chainlink" | "duet" | "story" | "job"; id: string; name: string };
const WHY = ["Harassment or hate", "Spam or scams", "Sexual or violent content", "Someone might be under 13", "Stolen music or images"];
// Report anything that isn't a post. Admins get a copy of what was reported.
export default function Report({ item, onClose }: { item: Flag; onClose: (note: string) => void }) {
  const [why, setWhy] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  return (
    <div role="dialog" aria-modal aria-label={`Report ${item.name}`} className="fixed inset-0 z-[95] grid place-items-center bg-black/70 p-4"><form className="glass w-full max-w-md space-y-4 p-6" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const { error } = await db!.rpc("flag", { what: item.kind, id_: item.id, why }); setBusy(false); if (error) setNote(error.message); else onClose("Reported to the admins. Thank you."); }}>
      <h2 className="break-words text-xl font-bold">Report {item.name}</h2>
      <div className="flex flex-wrap gap-2">{(item.kind === "duet" ? ["Lied about their age", "Treating it like dating", "Fake or not who they say", "Asked for money", ...WHY.slice(0, 3)] : WHY).map((w) => <button key={w} type="button" aria-pressed={why === w} onClick={() => setWhy(w)} className={`chip ${why === w ? "!bg-purple" : ""}`}>{w}</button>)}</div>
      <label className="block">What’s wrong?<textarea required minLength={3} maxLength={300} rows={3} value={why} onChange={(e) => setWhy(e.target.value)} className="mt-1 w-full rounded-xl bg-line px-4 py-3" /></label>
      <p role="alert" className="text-red-300 empty:hidden">{note}</p><div className="flex gap-2"><button disabled={busy || why.trim().length < 3} className="rounded-full bg-red-600 px-6 py-2 font-semibold disabled:opacity-40">Send report</button><button type="button" className="chip !px-5" onClick={() => onClose("")}>Cancel</button></div></form></div>
  );
}
export const block = async (id: string, name: string) => { if (!confirm(`Block ${name}? You won’t see each other’s posts, and they can’t follow you, comment or join your lives. They aren’t told.`)) return ""; const { error } = await db!.from("blocks").insert({ blocked: id }); return error && error.code !== "23505" ? error.message : `${name} is blocked. You can undo this in Settings.`; };
