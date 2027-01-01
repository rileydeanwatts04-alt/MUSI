"use client";
import { useId } from "react";
import { useArt } from "@/lib/art";
// Artwork for songs without a cover photo: a glowing piece of sheet music, always the same one for the same song.
const INKS = [["#5b16d6", "#14052e", "#d9bcff"], ["#2b1a8f", "#0a0626", "#a9b8ff"], ["#8a1fb8", "#1b0630", "#ffc2f4"], ["#3a0f7a", "#08040f", "#b67cff"], ["#1b3fa8", "#070a24", "#9fd0ff"], ["#a3195f", "#1d0620", "#ffb3d6"], ["#4a1fd1", "#1a0a4a", "#ffffff"], ["#611b9c", "#050308", "#e3a6ff"]];
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const dice = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) / 16777216; };
export const notesOf = (id: string, n: number) => { const r = dice(hash(id) ^ 97); let y = 2 + Math.floor(r() * 5); return Array.from({ length: n }, (_, i) => { y = Math.max(0, Math.min(8, y + Math.round((r() - 0.5) * 5))); return { x: (i + 0.5 + (r() - 0.5) * 0.35) / n, y }; }); };
export function Score({ id, on = false, className = "" }: { id: string; on?: boolean; className?: string }) {
  const u = useId().replace(/:/g, ""), [a, b, note] = INKS[hash(id) % INKS.length], r = dice(hash(id)), turn = [-16, -9, 8, 14][Math.floor(r() * 4)], size = 1 + r() * 0.4, n = 3 + Math.floor(r() * 2), gap = 21, top = 100 - gap * 2, gx = 20 + r() * 60, gy = 5 + r() * 40, beam = r() > 0.45 && n > 3;
  const at = notesOf(id, n).map((m) => ({ x: 14 + m.x * 172, y: top + gap * 4 - (m.y * gap) / 2 })), high = Math.min(...at.slice(0, 2).map((m) => m.y)) - 62;
  return <svg viewBox="0 0 200 200" aria-hidden preserveAspectRatio="xMidYMid slice" className={`score block ${on ? "score-on" : ""} ${className}`}><defs><radialGradient id={`g${u}`} cx={`${gx}%`} cy={`${gy}%`} r="95%"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient></defs><rect width="200" height="200" fill={`url(#g${u})`} /><g transform={`rotate(${turn} 100 100) translate(100 100) scale(${size.toFixed(2)}) translate(-100 -100)`}>
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-80 ${top + i * gap}H280`} stroke={note} opacity=".26" strokeWidth="1.5" />)}
    {at.map((m, i) => { const up = m.y > 92 || (beam && i < 2), end = beam && i < 2 ? high : up ? m.y - 62 : m.y + 62, sx = up ? m.x + 12.4 : m.x - 12.4; return <g key={i} className="score-note" style={{ animationDelay: `${i * -0.23}s` }}><circle cx={m.x} cy={m.y} r="27" fill={note} opacity=".13" /><path d={`M${sx} ${m.y}V${end}`} stroke={note} strokeWidth="3.6" strokeLinecap="round" />{beam && i === 0 && <path d={`M${sx} ${high + 3}H${at[1].x + 12.4}`} stroke={note} strokeWidth="9" />}<ellipse cx={m.x} cy={m.y} rx="14" ry="10" transform={`rotate(-22 ${m.x} ${m.y})`} fill={note} /></g>; })}</g></svg>;
}
// A song's picture: its own photo if it has one, otherwise its score.
export default function Art({ id, on = false, className = "" }: { id: string; on?: boolean; className?: string }) { const src = useArt(id); return src ? <img src={src} alt="" className={`block object-cover ${className}`} /> : <Score id={id} on={on} className={className} />; }
