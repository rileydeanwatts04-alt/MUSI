"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { capture } from "@/lib/engine";
import { keyName } from "@/lib/music";
import { current, safe } from "@/lib/shared";
import { useStudio } from "@/lib/store";
import { db } from "@/lib/supabase";

const EXT: Record<string, string> = { "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg" };
export default function ShareDialog({ onClose }: { onClose: () => void }) {
  const s = useStudio(), [text, setText] = useState(""), [credits, setCredits] = useState(""), [owner, setOwner] = useState(false), [finish, setFinish] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const end = Math.max(0, ...s.tracks.flatMap((t) => t.regions.map((r) => r.start + r.length))), secs = Math.ceil((end * 60) / s.bpm) + 1, hasAudio = s.tracks.some((t) => t.kind === "Audio" && t.regions.length);
  useEffect(() => { if (s.collab && db) (async () => { const me = (await db.auth.getSession()).data.session?.user.id; const { data } = await db.from("collabs").select("owner,collab_members(role,profiles(name))").eq("id", s.collab!).maybeSingle(); if (data) { setOwner(data.owner === me); setCredits((data.collab_members as unknown as { role: string; profiles: { name: string } | null }[]).map((m) => `${m.profiles?.name}${m.role && m.role !== "Owner" ? ` (${m.role})` : ""}`).join(", ")); } })(); }, [s.collab]);
  const post = async () => {
    setBusy(true); setNote(`Recording your song. It plays through once, about ${secs} seconds…`);
    try {
      const me = (await db!.auth.getSession()).data.session?.user.id; if (!me) throw new Error("Sign in to share.");
      const blob = await capture(), ext = EXT[blob.type]; if (!ext) throw new Error("This computer can’t make a clip. Export a WAV instead."); if (blob.size > 10 * 1024 * 1024) throw new Error("That’s over 10 MB. Try a shorter song.");
      setNote("Uploading…"); const path = `${me}/${crypto.randomUUID()}.${ext}`, up = await db!.storage.from("clips").upload(path, blob, { contentType: blob.type }); if (up.error) throw new Error(up.error.message);
      const body = [text.trim(), `🎵 ${s.name} · ${s.bpm} BPM${s.music ? ` · ${keyName(s.music)}` : ""}`, credits && `Made by ${credits}`].filter(Boolean).join("\n").slice(0, 1000), { error } = await db!.from("posts").insert({ body, audio: path, kind: "post" });
      if (error) { await db!.storage.from("clips").remove([path]); throw new Error(error.message); }
      if (finish && s.collab) { const { error: e2 } = await db!.from("collabs").update({ status: "finished", progress: 100 }).eq("id", s.collab); if (e2) return setNote(`Posted, but the collab couldn’t be marked finished: ${e2.message}`); }
      setNote("Posted to Community!");
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  };
  const preset = async () => {
    const b = current(), tracks = b.tracks.filter((t) => t.pattern); if (!tracks.length) return setNote("Presets need at least one built-in part. Recordings can’t be shared as presets."); setBusy(true);
    const { error } = await db!.from("presets").insert({ name: b.name.trim().slice(0, 60), genre: b.music.genre, bpm: b.bpm, music_key: keyName(b.music), project: safe({ ...b, tracks }) }); setBusy(false); setNote(error ? `That didn’t work: ${error.message}` : "Shared! Find it under Community in the presets.");
  };
  return (
    <div role="dialog" aria-modal aria-label="Share" className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4"><div className="glass w-full max-w-md space-y-4 p-6">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Share “{s.name}”</h2><button aria-label="Close" disabled={busy} onClick={onClose}><X /></button></div>
      <textarea aria-label="Say something about it" rows={3} maxLength={600} placeholder="Say something about it… add #hashtags" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-xl bg-line px-4 py-3" />
      {credits && <p className="text-slate-300">Credits: {credits}</p>}
      {s.collab && owner && <label className="flex items-center gap-2"><input type="checkbox" checked={finish} onChange={(e) => setFinish(e.target.checked)} />This is the finished song. Close the collab.</label>}
      <button disabled={busy || !end} onClick={post} className="w-full rounded-full bg-purple py-3 font-semibold disabled:opacity-50">Post to Community</button>
      <button disabled={busy} onClick={preset} className="w-full rounded-full bg-line py-3 font-semibold disabled:opacity-50">Share as a preset</button>
      <p className="text-xs text-slate-400">Only share music you made or have permission to use.{hasAudio && " Presets include your built-in parts, not your recordings."}</p>
      <p aria-live="polite" className="text-purple empty:hidden">{note}</p></div></div>
  );
}
