"use client";
import { useCallback, useEffect, useState } from "react";
import { Cloud, CloudRain, CloudSun, Sun, Zap } from "lucide-react";
import { db } from "@/lib/supabase";
const MOODS = [["sunny", "Sunny", Sun, "On top of the world"], ["breezy", "Breezy", CloudSun, "Taking it easy"], ["cloudy", "Cloudy", Cloud, "A bit stuck"], ["rainy", "Rainy", CloudRain, "Feeling it tonight"], ["stormy", "Stormy", Zap, "Loud and restless"]] as const;
// The mood of everyone on Musi today, shown as weather.
export default function Weather() {
  const [mine, setMine] = useState<string | null>(null), [counts, setCounts] = useState<Record<string, number>>({}), [note, setNote] = useState("");
  const load = useCallback(async () => { const { data } = await db!.rpc("mood_today"); if (data) { setMine((data as { mine: string | null }).mine); setCounts((data as { counts: Record<string, number> }).counts ?? {}); } }, []);
  useEffect(() => { if (db) load(); }, [load]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0), top = MOODS.slice().sort((a, b) => (counts[b[0]] ?? 0) - (counts[a[0]] ?? 0))[0], Icon = top[2];
  return <section className="glass space-y-4 p-6"><div className="flex items-center gap-4">{!!total && <Icon size={44} className="shrink-0 text-amber-300" />}<div><h2 className="text-xl font-semibold">{total ? `It’s ${top[1].toLowerCase()} on Musi today` : "What’s the weather in your head?"}</h2><p className="text-slate-400">{total ? `${top[3]}, going by ${total} ${total === 1 ? "person" : "people"}` : "Pick a mood. Everyone’s adds up to today’s forecast."}</p></div></div><div className="flex flex-wrap gap-2">{MOODS.map(([k, n, I]) => <button key={k} aria-pressed={mine === k} className={`chip ${mine === k ? "!bg-purple" : ""}`} onClick={async () => { const { error } = await db!.rpc("set_mood", { m: k }); setNote(error?.message ?? ""); load(); }}><I size={16} />{n}</button>)}</div><p role="status" className="text-purple empty:hidden">{note}</p></section>;
}
