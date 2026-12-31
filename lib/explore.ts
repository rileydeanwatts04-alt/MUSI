import { useCallback, useEffect, useState } from "react";
import { db } from "./supabase";
export type Artist = { id: string; name: string; avatar: string; plus: string; role: string; badges: string[]; tags: string[]; genres: string[]; location: string; followers: number };
export type Song = { id: string; body: string; audio: string; at: string; by: Artist | null; likes?: number; comments?: number; plays?: number; day?: string; added?: string; added_by?: string; entry?: string; secs?: number; status?: string; mine?: boolean };
export const call = async <T,>(name: string, args: Record<string, unknown> = {}): Promise<{ data: T | null; error: string }> => { const { data, error } = await db!.rpc(name, args); return { data: data as T, error: error?.message ?? "" }; };
// Loads one list from Musi's server and says plainly if it can't.
export function useCall<T>(name: string, args: Record<string, unknown> = {}) {
  const key = JSON.stringify(args), [data, setData] = useState<T | null>(null), [note, setNote] = useState("Loading…");
  const load = useCallback(async () => { const r = await call<T>(name, JSON.parse(key)); setNote(r.error); if (!r.error) setData(r.data); }, [name, key]);
  useEffect(() => { setNote("Loading…"); setData(null); load(); }, [load]);
  return { data, note, setNote, load };
}
export const songName = (s: Song) => (s.body && !/^🎵$/.test(s.body) ? s.body.split("\n")[0] : s.by ? `Song by ${s.by.name}` : "Mystery song");
export const field = "mt-1 w-full rounded-xl bg-line px-4 py-2.5 font-normal";
export const main = "rounded-full bg-purple px-6 py-2.5 font-semibold disabled:opacity-40";
export const when = (d: string) => new Date(d).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const songLength = (src: string) => new Promise<number>((ok) => { const a = new Audio(); a.preload = "metadata"; const done = (n: number) => { clearTimeout(t); ok(n); }, t = setTimeout(() => done(0), 12000); a.onloadedmetadata = () => { if (a.duration === Infinity) { a.currentTime = 1e7; a.ontimeupdate = () => done(Number.isFinite(a.duration) ? Math.round(a.duration) : 0); } else done(Math.round(a.duration) || 0); }; a.onerror = () => done(0); a.src = src; });
