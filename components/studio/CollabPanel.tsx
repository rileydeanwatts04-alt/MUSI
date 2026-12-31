"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Chat, Versions, versionsOf, type Version } from "@/components/collab/Room";
import { saveVersion } from "@/lib/shared";
import { useStudio } from "@/lib/store";
import { db } from "@/lib/supabase";

export default function CollabPanel() {
  const { collab, base, id } = useStudio(), [list, setList] = useState<Version[]>([]), [title, setTitle] = useState(""), [member, setMember] = useState(true), [text, setText] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    if (!collab || !db) return;
    try { setList(await versionsOf(collab)); } catch (e) { setNote((e as Error).message); }
    const me = (await db.auth.getSession()).data.session?.user.id ?? "", { data } = await db.from("collabs").select("title,collab_members(member)").eq("id", collab).maybeSingle();
    if (data) { setTitle(data.title); setMember((data.collab_members as { member: string }[]).some((m) => m.member === me)); } else setMember(false);
  }, [collab]);
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 12000); return () => clearInterval(t); }, [load]);
  if (!collab) return <section className="glass space-y-3 p-4"><h2 className="font-semibold">Make this together</h2><p className="text-slate-300">Turn this project into a collab. Everyone in it can open it, add parts and save new versions.</p><Link href={`/collaborate?new=${id}`} className="chip w-fit !bg-purple">Start a collab</Link></section>;
  const behind = list.length > 0 && base !== undefined && list[0].id !== base;
  const save = async () => {
    setBusy(true); setNote("Saving…");
    try { const now = await versionsOf(collab); if (now.length && now[0].id !== base && !confirm(`${now[0].profiles?.name ?? "Someone"} saved a newer version while you were working. Save yours on top? Theirs stays in the history.`)) { setBusy(false); setNote(""); return load(); } await saveVersion(collab, text.trim()); setText(""); setNote("Saved for everyone."); await load(); }
    catch (e) { setNote((e as Error).message); } setBusy(false);
  };
  return (<>
    <section className="glass space-y-3 p-4"><Link href={`/collaborate?id=${collab}`} className="block font-semibold underline">{title || "Collab"}</Link>
      {behind && <p role="status" className="rounded-xl bg-teal/20 p-2 text-teal">{list[0].profiles?.name ?? "Someone"} saved a newer version. Open it below to hear it.</p>}
      {member ? <><input aria-label="What changed" maxLength={200} placeholder="What changed? e.g. new bass" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-xl bg-line px-3" /><button disabled={busy} onClick={save} className="w-full rounded-xl bg-purple py-2 font-semibold disabled:opacity-50">Save version for everyone</button></> : <p className="text-slate-300">You’re trying out this project. Join the collab to save changes to it.</p>}
      <p aria-live="polite" className="text-purple empty:hidden">{note}</p></section>
    <section className="glass space-y-3 p-4"><h2 className="font-semibold">Versions</h2><Versions list={list} collab={collab} base={base} onNote={setNote} /></section>
    {member && <section className="glass space-y-3 p-4"><h2 className="font-semibold">Chat</h2><Chat collab={collab} title={title} /></section>}
  </>);
}
