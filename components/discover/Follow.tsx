"use client";
import { useState } from "react";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import Badges from "@/components/Badges";
import type { Artist } from "@/lib/explore";
import { db } from "@/lib/supabase";
// An artist you don't follow yet, and the real reason they're here.
export function Follow({ a }: { a: Artist & { why: string } }) {
  const [on, setOn] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const flip = async () => { setBusy(true); const me = (await db!.auth.getSession()).data.session?.user.id, { error } = on ? await db!.from("follows").delete().match({ follower: me, followed: a.id }) : await db!.from("follows").insert({ followed: a.id }); setBusy(false); setNote(error?.message ?? ""); if (!error) setOn(!on); };
  return <div className="flex min-w-0 items-center gap-3 border-b border-line py-3.5"><Avatar src={a.avatar || undefined} name={a.name} className="h-12 w-12 shrink-0" /><div className="min-w-0 flex-1"><Link href={`/user?id=${a.id}`} className="flex items-center gap-1.5 font-semibold hover:underline"><span className="truncate">{a.name}</span><Badges list={a.badges} role={a.role} plus={a.plus} max={0} /></Link><p className="text-sm text-slate-400">{note || a.why}</p></div><button aria-pressed={on} aria-label={`${on ? "Unfollow" : "Follow"} ${a.name}`} disabled={busy} onClick={flip} className={`chip shrink-0 !px-4 !py-2 ${on ? "" : "!bg-purple"}`}>{on ? "Following" : "Follow"}</button></div>;
}
