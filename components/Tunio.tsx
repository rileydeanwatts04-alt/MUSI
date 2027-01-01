"use client";
import { useState } from "react";
import Link from "next/link";
import InstallTunio from "./InstallTunio";
import { Handshake, Upload } from "lucide-react";
import { audioType } from "@/lib/genres";
import { dropSong, LONG, NORMAL, putSong } from "@/lib/audio";
import { usePremium } from "@/lib/premium";
import { db } from "@/lib/supabase";

// Our studio partner: make the song in Tunio, then post it to Musi from here.
export default function Tunio() {
  const [file, setFile] = useState<File | null>(null), [text, setText] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const long = usePremium((s) => s.tier === "artist");
  const pick = (f: File) => { setDone(false); if (!audioType(f.name)) return setNote("Save your song from Tunio as an MP3 or WAV, then pick that file."); if (f.size > (long ? LONG : NORMAL)) return setNote(long ? "That’s over 50 MB. Save it from Tunio as an MP3 instead." : "That’s over 10 MB. Save it from Tunio as an MP3, or get up to 50 MB with musi+ Artist."); setNote(""); setFile(f); };
  const post = async (e: React.FormEvent) => {
    e.preventDefault(); if (!file) return; setBusy(true); setNote("Uploading…");
    const me = (await db!.auth.getSession()).data.session?.user.id, [ext, type] = audioType(file.name);
    if (!me) { setBusy(false); return setNote("Sign in to share your song."); }
    const { path, ...up } = await putSong(me, file, ext, type); if (up.error) { setBusy(false); return setNote(`Your song didn’t upload: ${up.error.message}`); }
    const { error } = await db!.from("posts").insert({ body: text.trim() || "🎵", audio: path, kind: "post" }); setBusy(false);
    if (error) { await dropSong(path); return setNote(error.message); } setFile(null); setText(""); setNote(""); setDone(true);
  };
  return (
    <section aria-labelledby="tunio" className="space-y-5 rounded-[24px] bg-gradient-to-br from-[#5b21b6] via-[#3b1a78] to-[#160c2b] p-6 sm:p-9">
      <div className="space-y-2"><p className="flex w-fit items-center gap-2 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-4 py-2 font-bold text-[#2b1500]"><Handshake size={18} />Official Musi partner</p><h1 id="tunio" className="max-w-xl text-3xl font-extrabold sm:text-4xl">Tunio is our studio partner</h1><p className="max-w-xl text-lg text-white/85">Make your song in their incredible free studio, then upload it here and share it with the world.</p></div>
      <video controls playsInline preload="none" poster="/tunio.jpg" src="/tunio.mp4" aria-label="Video: Musi and Tunio are partners" className="aspect-video w-full rounded-[24px] bg-black" onPlay={() => document.querySelectorAll("audio").forEach((a) => a.pause())} />
      <div className="grid gap-4 md:grid-cols-2">
        <InstallTunio />
        <form onSubmit={post} className="flex flex-col items-start gap-3 rounded-[24px] bg-black/25 p-5"><b className="flex items-center gap-2 text-lg"><Upload size={20} />2. Share it on Musi</b>
          {file ? <><p className="max-w-full truncate text-white/80">{file.name}</p><input aria-label="Say something about your song" maxLength={600} placeholder="Say something about it… add #hashtags" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-xl bg-black/30 px-4" /><p className="text-xs text-white/70">Only share music you made or have permission to use.</p><div className="flex gap-2"><button disabled={busy} className="rounded-full bg-white px-6 py-3 font-semibold text-[#4c1d95] disabled:opacity-60">{busy ? "Uploading…" : "Post my song"}</button><button type="button" disabled={busy} className="px-3 underline" onClick={() => setFile(null)}>Change</button></div></>
            : <><p className="text-white/80">{done ? <>Your song is live. <Link href="/community" className="font-semibold text-white underline">See it in Community</Link></> : "Pick the song you saved and post it for everyone to hear."}</p><label className="mt-auto flex cursor-pointer items-center gap-2 rounded-full border border-white/50 px-6 py-3 font-semibold"><Upload size={18} />{done ? "Upload another" : "Upload my song"}<input type="file" accept=".mp3,.wav,.m4a,.ogg,audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pick(f); }} /></label></>}
          <p role="status" className="empty:hidden">{note}</p></form></div>
    </section>
  );
}
