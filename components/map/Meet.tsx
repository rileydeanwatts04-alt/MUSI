"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import type { Spot } from "@/lib/where";
export type Near = { member: string; lat: number; lng: number; profiles: { name: string; tags: string[] } | null };
// Who's chosen to be on the map right now. Everyone's position is rounded to about 5 km.
export function useNear() {
  const [near, setNear] = useState<Near[]>([]), [mine, setMine] = useState(""), [until, setUntil] = useState("");
  const look = useCallback(async () => { const uid = (await db?.auth.getSession())?.data.session?.user.id ?? ""; if (!uid) return; setMine(uid); const { data } = await db!.from("locations").select("member,lat,lng,until,profiles(name,tags)").gt("until", new Date().toISOString()).limit(300); if (!data) return; setNear(data as unknown as Near[]); setUntil(data.find((x) => x.member === uid)?.until ?? ""); }, []);
  useEffect(() => { look(); const t = setInterval(() => { if (!document.hidden) look(); }, 60000); return () => clearInterval(t); }, [look]);
  return { near: near.filter((n) => n.member !== mine), mine, until, look };
}
export default function Meet({ spot, until, mine, look, locate }: { spot: Spot | null; until: string; mine: string; look: () => void; locate: () => void }) {
  const [hours, setHours] = useState(4), [note, setNote] = useState(""); if (!mine) return null;
  const share = async () => { if (!spot) return locate(); const { error } = await db!.rpc("share_location", { at_lat: spot[0], at_lng: spot[1], hours }); setNote(error?.message ?? ""); look(); }, stop = async () => { const { error } = await db!.from("locations").delete().eq("member", mine); setNote(error?.message ?? ""); look(); };
  return <section className="space-y-3"><div><h3 className="text-base">{until ? `You’re on the map until ${new Date(until).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : "Meet musicians near you"}</h3><p className="text-sm text-slate-400">Members see your name and rough area, to about 5 km. Never your exact spot.</p></div><p role="status" className="empty:hidden">{note}</p>
    <div className="flex flex-wrap gap-2">{until ? <><button className="chip !px-4 !py-2.5" onClick={share}>Update my area</button><button className="chip !bg-red-600 !px-4 !py-2.5" onClick={stop}>Stop sharing</button></> : <><select aria-label="Share for" value={hours} onChange={(e) => setHours(+e.target.value)} className="rounded-xl bg-line px-3"><option value={1}>1 hour</option><option value={4}>4 hours</option><option value={24}>24 hours</option></select><button className="press rounded-xl bg-purple px-5 py-2.5 font-semibold" onClick={share}>{spot ? "Share my area" : "Find me first"}</button></>}</div></section>;
}
