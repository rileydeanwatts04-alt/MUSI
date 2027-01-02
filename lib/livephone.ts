import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "./supabase";
import { rpc } from "./live";
const SMALL = "(max-width: 767px), (pointer: coarse) and (max-height: 500px)";
// True on a phone, either way up.
export function useSmall() {
  const [on, set] = useState(() => typeof window !== "undefined" && matchMedia(SMALL).matches);
  useEffect(() => { const m = matchMedia(SMALL), f = () => set(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return on;
}
// How much of the bottom of the screen the keyboard covers.
export function useKeyboard() {
  const [h, set] = useState(0);
  useEffect(() => { const v = window.visualViewport; if (!v) return; const f = () => set(document.activeElement?.matches("input,textarea") ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0), later = () => setTimeout(f, 60); v.addEventListener("resize", f); v.addEventListener("scroll", f); addEventListener("focusin", later); addEventListener("focusout", later); return () => { v.removeEventListener("resize", f); v.removeEventListener("scroll", f); removeEventListener("focusin", later); removeEventListener("focusout", later); }; }, []);
  return h;
}
// Stops the phone going to sleep in the middle of a live.
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return; let lock: WakeLockSentinel | null = null, gone = false;
    const ask = () => { if (!document.hidden) navigator.wakeLock.request("screen").then((l) => { if (gone) l.release().catch(() => {}); else lock = l; }).catch(() => {}); };
    ask(); document.addEventListener("visibilitychange", ask); return () => { gone = true; document.removeEventListener("visibilitychange", ask); lock?.release().catch(() => {}); };
  }, [on]);
}
// Profile pictures for the people in the chat, each asked for once.
const faces: Record<string, string> = {};
export function useFaces(ids: string[]) {
  const [, draw] = useState(0), key = Array.from(new Set(ids)).sort().join(",");
  useEffect(() => { const want = key.split(",").filter((i) => i && !(i in faces)); if (!want.length || !db) return; want.forEach((i) => { faces[i] = ""; }); db.from("profiles").select("id,avatar").in("id", want).then(({ data }) => { if (!Array.isArray(data)) return; data.forEach((p) => { faces[p.id] = p.avatar ?? ""; }); draw((n) => n + 1); }); }, [key]);
  return faces;
}
export type Live = { id: string; title: string; host: string; hearts: number; profiles: { name: string; avatar: string } | null };
export const livesNow = async () => { const { data, error } = await db!.from("lives").select("id,title,host,hearts,profiles!lives_host_fkey(name,avatar)").is("ended_at", null).gt("seen_at", new Date(Date.now() - 45000).toISOString()).order("created_at", { ascending: false }).limit(50); if (error) throw new Error(error.message); return data as unknown as Live[]; };
export const short = (n: number) => (n < 1000 ? String(n) : n < 1e6 ? `${(Math.floor(n / 100) / 10).toString()}K` : `${Math.floor(n / 1e5) / 10}M`);
export const clock = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)), p = (x: number) => String(x).padStart(2, "0"); return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`; };
export const shareLive = async (id: string, title: string, who: string) => { const url = `https://rileydeanwatts04-alt.github.io/MUSI/app/live/?id=${id}`; try { if (navigator.share) { await navigator.share({ title: `${who} is live on Musi`, text: title, url }); return ""; } await navigator.clipboard.writeText(url); return "Link copied."; } catch (e) { return (e as Error).name === "AbortError" ? "" : "That didn’t work. Try again."; } };
// Hearts that float up. Yours show at once and are sent together, other people's show when the count goes up.
export type Beat = { id: number; x: number; y: number | null; c: string; d: number };
const INK = ["#ff4d8d", "#ac70ff", "#ff7a59", "#5ec8ff", "#ffd166"];
export function useHearts(live: string, total: number | null) {
  const [beats, setBeats] = useState<Beat[]>([]), [mine, setMine] = useState(0), wait = useRef(0), sent = useRef(0), last = useRef<number | null>(null), no = useRef(0);
  const fly = useCallback((x: number, y: number | null, d = 0) => { const id = ++no.current; setBeats((b) => [...b.slice(-23), { id, x, y, d, c: INK[id % INK.length] }]); setTimeout(() => setBeats((b) => b.filter((z) => z.id !== id)), 2200 + d); }, []);
  const tap = useCallback((x = 0, y: number | null = null) => { fly(x, y); wait.current++; setMine((m) => m + 1); }, [fly]);
  useEffect(() => { const t = setInterval(() => { if (!wait.current || !live) return; const n = Math.min(15, wait.current); wait.current -= n; sent.current += n; rpc("live_hearts", { l: live, n }).catch(() => {}); }, 1000); return () => clearInterval(t); }, [live]);
  useEffect(() => { if (total === null) return; if (last.current === null) { last.current = total; return; } const up = total - last.current; last.current = total; if (up <= 0) return; const own = Math.min(up, sent.current); sent.current -= own; setMine((m) => Math.max(0, m - own)); for (let i = 0; i < Math.min(8, up - own); i++) fly(0, null, i * 160); }, [total, fly]);
  return { beats, tap, count: (total ?? 0) + mine };
}
