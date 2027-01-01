"use client";
import { useState } from "react";
import People, { type Person } from "@/components/People";
import { putSong } from "@/lib/audio";
import { audioType } from "@/lib/genres";
import { fitImage } from "@/lib/image";
import { call, field, main, songLength } from "@/lib/explore";
import { EVENTS, type Kind } from "@/lib/events";
import { db } from "@/lib/supabase";
const stamp = (d: Date) => new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export default function Make({ kind, onClose }: { kind: Kind; onClose: (id?: string) => void }) {
  const [pic, setPic] = useState(""), [song, setSong] = useState<File | null>(null), [who, setWho] = useState<Person[]>([]), [note, setNote] = useState(""), [busy, setBusy] = useState(false), k = EVENTS[kind], timed = kind !== "album", ends = kind === "festival" || kind === "session";
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (n: string) => String(f.get(n) ?? "").trim(), iso = (n: string) => (v(n) ? new Date(v(n)).toISOString() : undefined); let audio = "", secs = 0;
    if (kind === "first" && !song) return setNote("Add your song."); if (kind === "takeover" && !who.length) return setNote("Pick who’s taking over."); setBusy(true); setNote("Setting it up…");
    if (song) { const type = audioType(song.name), url = URL.createObjectURL(song); secs = await songLength(url); URL.revokeObjectURL(url); if (!type || !secs) { setBusy(false); return setNote("That file won’t play. Use an MP3, M4A, WAV or OGG."); } if (secs > 1200) { setBusy(false); return setNote("Songs can be up to 20 minutes."); } const me = (await db!.auth.getSession()).data.session?.user.id ?? "", up = await putSong(me, song, type[0], type[1]); if (up.error) { setBusy(false); return setNote(song.size > 10485760 ? "That song is over 10 MB. musi+ Artist members can use up to 50 MB." : up.error.message); } audio = up.path; }
    const { data, error } = await call<string>("event_make", { j: { kind, title: v("title"), about: v("about"), picture: pic, audio, secs, who: who[0]?.id, starts: iso("starts"), ends: iso("ends") } }); setBusy(false); if (error) return setNote(error); onClose(data!);
  };
  return <div role="dialog" aria-modal aria-label={`Start a ${k.name}`} className="fixed inset-0 z-[80] overflow-y-auto bg-black/70 p-3 sm:p-6"><form onSubmit={save} className="mx-auto max-w-xl space-y-4 rounded-[24px] border border-white/10 bg-[#171320] p-5 sm:p-7"><h2 className="text-2xl font-bold">Start a {k.name}</h2><p className="text-slate-300">{k.about}</p>
    <label className="block font-semibold">{kind === "first" ? "Song name" : "Name"}<input name="title" required maxLength={80} className={field} /></label>{kind === "takeover" && <People label="Who’s taking over?" hint="They can write their own message and answer questions." max={1} list={who} set={setWho} />}
    {kind === "first" && <label className="block font-semibold">Your song<input type="file" accept=".mp3,.m4a,.wav,.ogg" required className={field} onChange={(e) => setSong(e.target.files?.[0] ?? null)} /><span className="mt-1 block font-normal text-slate-400">Nobody else gets it until the countdown ends.</span></label>}
    {timed && <label className="block font-semibold">Starts<input name="starts" type="datetime-local" required defaultValue={stamp(new Date(Date.now() + 36e5))} min={stamp(new Date())} className={field} /></label>}{ends && <label className="block font-semibold">Ends<input name="ends" type="datetime-local" required className={field} /></label>}{kind === "album" && <p className="text-slate-300">It starts as soon as you press the button and closes 24 hours later.</p>}
    <label className="block font-semibold">{kind === "session" ? "What’s the challenge?" : "Tell people about it"}<textarea name="about" rows={3} maxLength={600} required={kind === "session"} className={field} /></label>
    <div className="flex items-center gap-4">{pic && <img src={pic} alt="Cover" className="h-20 w-20 rounded-2xl object-cover" />}<label className="chip cursor-pointer !px-5 !py-2">{pic ? "Change cover" : "Add a cover"}<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { setPic(await fitImage(f, 900)); } catch { setNote("Try a JPG or PNG picture."); } }} /></label></div>
    <p role="alert" className="text-amber-200 empty:hidden">{note}</p><div className="flex gap-2"><button disabled={busy} className={main}>{busy ? "One moment…" : kind === "album" ? "Start the clock" : "Set it up"}</button><button type="button" className="chip !px-5" onClick={() => onClose()}>Cancel</button></div></form></div>;
}
