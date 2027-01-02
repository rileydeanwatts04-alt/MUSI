"use client";
import { useStories } from "@/lib/stories";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ImagePlus, Trash2 } from "lucide-react";
import Avatar from "./Avatar";
import Badges from "./Badges";
import { fitImage } from "@/lib/image";
import { db } from "@/lib/supabase";

type Edit = { id: string; what: string; created_at: string; profiles: { name: string } | null };
type Done = { id: string; body: string; comment: boolean; created_at: string; profiles: { name: string } | null };
// Staff post here as the official Musi account. The history shows which member of staff wrote each one.
export default function MusiAccount() {
  const [who, setWho] = useState<{ id: string; avatar: string; badges: string[] } | null>(null), [text, setText] = useState(""), [image, setImage] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [list, setList] = useState<Done[]>([]), [edits, setEdits] = useState<Edit[]>([]);
  const load = useCallback(async () => {
    setWho((await db!.from("profiles").select("id,avatar,badges").eq("official", true).maybeSingle()).data);
    setList(((await db!.from("official_posts").select("id,body,comment,created_at,profiles(name)").order("created_at", { ascending: false }).limit(20)).data as unknown as Done[]) ?? []);
    setEdits(((await db!.from("official_edits").select("id,what,created_at,profiles(name)").order("created_at", { ascending: false }).limit(20)).data as unknown as Edit[]) ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const post = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); const { error } = await db!.rpc("post_as_musi", { words: text.trim() || "📷", picture: image }); setBusy(false); if (error) return setNote(error.message); setText(""); setImage(""); setNote("Posted as Musi."); load(); };
  return (
    <section className="glass space-y-3 p-5"><div className="flex flex-wrap items-center gap-3"><Avatar src={who?.avatar} name="Musi" className="h-12 w-12" /><div><h2 className="flex items-center gap-2 text-lg font-semibold">Musi <Badges official /></h2><p className="text-slate-400">Post as the official Musi account</p></div>{who && <Link href={`/user?id=${who.id}`} className="chip !px-5 !py-2 sm:ml-auto">Change photo, banner and bio</Link>}<button className="chip !bg-purple !px-5 !py-2" onClick={() => useStories.setState({ adding: true, asMusi: true })}>Add a story as Musi</button></div>
      <form onSubmit={post} className="space-y-3"><textarea aria-label="Post as Musi" rows={3} maxLength={1000} placeholder="News, a shout-out, a new feature…" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-xl bg-line px-4 py-3" />
        {image && <div className="relative w-fit"><img src={image} alt="Preview" className="max-h-48 rounded-xl" /><button type="button" aria-label="Remove photo" className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5" onClick={() => setImage("")}><Trash2 size={15} /></button></div>}
        <div className="flex items-center gap-3"><label className="flex cursor-pointer items-center gap-2 text-purple"><ImagePlus size={20} />Photo<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { setImage(await fitImage(f)); } catch { setNote("Try a JPG or PNG picture."); } }} /></label><button disabled={busy || (!text.trim() && !image)} className="ml-auto rounded-lg bg-purple px-6 py-2 font-semibold disabled:opacity-40">Post as Musi</button></div></form>
      <p aria-live="polite" className="text-purple empty:hidden">{note}</p>
      {!!list.length && <details><summary className="cursor-pointer text-slate-300">Who posted what</summary><ul className="mt-2 space-y-2">{list.map((x) => <li key={x.id} className="break-words rounded-xl bg-line/60 px-3 py-2">{x.body}<small className="block text-slate-400">{x.comment ? "Reply" : "Post"} by {x.profiles?.name ?? "past staff"} · {new Date(x.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small></li>)}</ul></details>}
      {!!edits.length && <details><summary className="cursor-pointer text-slate-300">Who changed the profile and stories</summary><ul className="mt-2 space-y-2">{edits.map((x) => <li key={x.id} className="rounded-xl bg-line/60 px-3 py-2">{x.what === "story" ? "Added a story" : `Changed the ${x.what}`}<small className="block text-slate-400">{x.profiles?.name ?? "Past staff"} · {new Date(x.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small></li>)}</ul></details>}
    </section>
  );
}
