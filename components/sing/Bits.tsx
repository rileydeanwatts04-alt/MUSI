"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { PLAYER, type Tune } from "@/lib/sing";
export type Screen = { load: (video: string, start?: number, play?: boolean) => void; play: () => void; pause: () => void; stop: () => void; seek: (t: number) => void; vol: (v: number) => void; rate: (r: number) => void; now: () => number | null; at: () => number; long: () => number };
type Beat = { t: number; at: number; rate: number; state: number; long: number };
// YouTube's own player. Musi only asks it to play or stop, and reads the time. Nothing is ever drawn over it.
export const Video = forwardRef<Screen, { onEnd?: () => void; onReady?: () => void; onState?: (playing: boolean) => void; onBad?: () => void; title?: string }>(function Video({ onEnd, onReady, onState, onBad, title = "Karaoke video from YouTube" }, ref) {
  const f = useRef<HTMLIFrameElement>(null), b = useRef<Beat>({ t: 0, at: 0, rate: 1, state: -1, long: 0 }), [bad, setBad] = useState(""), [slow, setSlow] = useState(false), last = useRef(-1), on = useRef({ onEnd, onReady, onState, onBad }), video = useRef(""), up = useRef(false), wait = useRef<object | null>(null); on.current = { onEnd, onReady, onState, onBad };
  const say = (o: object) => f.current?.contentWindow?.postMessage({ sing: 1, ...o }, new URL(PLAYER).origin);
  useImperativeHandle(ref, () => ({ load: (v, start = 0, play = true) => { video.current = v; setBad(""); b.current = { ...b.current, t: start, at: 0, state: -1 }; last.current = -1; const o = { do: "load", video: v, start, play }; if (up.current) say(o); else wait.current = o; }, play: () => say({ do: "play" }), pause: () => say({ do: "pause" }), stop: () => say({ do: "stop" }), seek: (at) => { b.current.at = 0; say({ do: "seek", at }); }, vol: (vol) => say({ do: "vol", vol }), rate: (rate) => say({ do: "rate", rate }),
    // The time right now, or null while it's stopped, loading or showing an advert.
    now: () => { const x = b.current; return x.state === 1 && x.at && Date.now() - x.at < 1500 && x.t > 0.02 ? x.t + ((Date.now() - x.at) / 1000) * x.rate : null; }, at: () => b.current.t, long: () => b.current.long }), []);
  useEffect(() => {
    const t = setTimeout(() => !up.current && setSlow(true), 12000);
    const hear = (e: MessageEvent) => { if (e.source !== f.current?.contentWindow || e.data?.sing !== 1) return; const d = e.data;
      if (d.type === "ready") { up.current = true; setSlow(false); if (wait.current) { say(wait.current); wait.current = null; } on.current.onReady?.(); }
      if (d.type === "time" && d.video === video.current) { const same = d.t === b.current.t; b.current = { t: d.t, at: same && d.state === 1 ? b.current.at : d.at, rate: d.rate, state: d.state, long: d.long }; }
      if (d.type === "state" && d.video === video.current && d.state !== last.current) { last.current = d.state; b.current.state = d.state; on.current.onState?.(d.state === 1); if (d.state === 0) on.current.onEnd?.(); }
      if (d.type === "error" && (!d.video || d.video === video.current)) on.current.onBad?.();
      if (d.type === "error") setBad(d.code === 101 || d.code === 150 ? "The channel doesn’t allow this song to play here. Pick another one." : d.code === 100 ? "This song has been taken off YouTube. Pick another one." : d.code === 0 ? "Couldn’t reach YouTube. Check your internet and try again." : "YouTube couldn’t play this one. Try again, or pick another.");
      if (d.type === "tap") setBad("Press play on the video to start."); };
    addEventListener("message", hear); return () => { clearTimeout(t); removeEventListener("message", hear); };
  }, []);
  return <div className="space-y-2"><iframe ref={f} title={title} src={PLAYER} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" className="block aspect-video min-h-[200px] w-full rounded-2xl border-0 bg-black" /><p role="alert" className="font-semibold text-amber-300 empty:hidden">{bad || (slow ? "The video is taking a while. Check your internet." : "")}</p></div>;
});
export const Name = ({ s, big }: { s: Tune; big?: boolean }) => <div className="min-w-0"><p className={`break-words font-bold ${big ? "text-2xl" : ""}`}>{s.song}</p><p className="break-words text-slate-300">{s.artist || "Karaoke"}</p></div>;
export const thumb = (s: Tune) => `https://i.ytimg.com/vi/${s.video}/mqdefault.jpg`;
export const Credit = () => <p className="text-sm text-slate-400">Songs come from karaoke channels on YouTube and play in YouTube’s player, sometimes with adverts. By singing you agree to the <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a>.</p>;
// A moving line that shows how high or low you're singing.
export function Trail({ note }: { note: () => number }) {
  const c = useRef<HTMLCanvasElement>(null), n = useRef(note); n.current = note;
  useEffect(() => { let f = 0, last = 0, mid = 57; const list: number[] = []; const go = (t: number) => { f = requestAnimationFrame(go); if (t - last < 40) return; last = t; const k = c.current; if (!k) return; const x = k.getContext("2d")!, v = n.current(); list.push(v); if (list.length > 150) list.shift(); if (v) mid += (v - mid) * 0.02; x.clearRect(0, 0, k.width, k.height); x.lineCap = "round"; x.lineWidth = 7; for (let i = 1; i < list.length; i++) { if (!list[i] || !list[i - 1] || Math.abs(list[i] - list[i - 1]) > 5) continue; const y = (m: number) => k.height / 2 - (m - mid) * 5; x.strokeStyle = `hsla(${265 + (list[i] - mid) * 5},95%,72%,${0.15 + (0.85 * i) / list.length})`; x.beginPath(); x.moveTo(((i - 1) / 150) * k.width, y(list[i - 1])); x.lineTo((i / 150) * k.width, y(list[i])); x.stroke(); } }; f = requestAnimationFrame(go); return () => cancelAnimationFrame(f); }, []);
  return <canvas ref={c} width={900} height={130} role="img" aria-label="A line that goes up and down with your voice" className="h-24 w-full rounded-2xl bg-line/60" />;
}
// Faces that glow while that person's singing.
export function Glow({ level, children }: { level: () => number; children: React.ReactNode }) {
  const r = useRef<HTMLSpanElement>(null), l = useRef(level); l.current = level;
  useEffect(() => { const t = setInterval(() => { const v = Math.min(1, l.current() * 7); if (r.current) r.current.style.boxShadow = v > 0.06 ? `0 0 0 ${3 + v * 4}px rgb(var(--accent)), 0 0 ${12 + v * 34}px rgb(var(--accent) / .9)` : "none"; }, 90); return () => clearInterval(t); }, []);
  return <span ref={r} className="inline-block shrink-0 rounded-full transition-shadow duration-100">{children}</span>;
}
