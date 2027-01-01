"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Score } from "@/components/sig/Score";
import Badges from "@/components/Badges";
import { plural } from "@/components/fans/Bits";
import type { Artist } from "@/lib/explore";
import { db } from "@/lib/supabase";
// Big cards for artists someone might like, each with the real reason it's there.
export function FollowButton({ a, className = "" }: { a: { id: string; name: string }; className?: string }) {
  const [on, setOn] = useState(false), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const flip = async () => { setBusy(true); const me = (await db!.auth.getSession()).data.session?.user.id, { error } = on ? await db!.from("follows").delete().match({ follower: me, followed: a.id }) : await db!.from("follows").insert({ followed: a.id }); setBusy(false); setBad(error?.message ?? ""); if (!error) setOn(!on); };
  return <><button aria-pressed={on} aria-label={`${on ? "Unfollow" : "Follow"} ${a.name}`} disabled={busy} onClick={flip} className={`press shrink-0 rounded-lg px-4 py-2 font-semibold ${on ? "bg-white/10" : "bg-purple"} ${className}`}>{on ? "Following" : "Follow"}</button>{bad && <span role="alert" className="sr-only">{bad}</span>}</>;
}
export const useBanners = (ids: string) => { const [m, setM] = useState<Record<string, string>>({}); useEffect(() => { if (ids) db!.from("profiles").select("id,banner").in("id", ids.split(",")).then(({ data }) => setM(Object.fromEntries((data ?? []).map((x) => [x.id, x.banner])))); }, [ids]); return m; };
export default function ArtistCards({ list }: { list: (Artist & { why: string })[] }) {
  const art = useBanners(list.map((a) => a.id).join());
  return <ul className="snap">{list.map((a) => <li key={a.id} className="glow w-60 overflow-hidden rounded-2xl bg-[#150c26] sm:w-72"><Link href={`/user?id=${a.id}`} aria-label={a.name} tabIndex={-1} className="relative block aspect-[5/4] overflow-hidden">{art[a.id] || a.avatar ? <img src={art[a.id] || a.avatar} alt="" className="h-full w-full object-cover" /> : <Score id={a.id} className="h-full w-full" />}<span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#150c26] to-transparent" /></Link><div className="flex items-end gap-3 p-4 pt-1"><div className="min-w-0 flex-1"><Link href={`/user?id=${a.id}`} className="flex items-center gap-1.5 text-lg font-bold hover:underline"><span className="truncate">{a.name}</span><Badges list={a.badges} role={a.role} max={0} /></Link><p className="truncate text-sm text-slate-400">{plural(a.followers, "follower")}</p><p className="truncate text-sm text-slate-400">{a.why}</p></div><FollowButton a={a} /></div></li>)}</ul>;
}
