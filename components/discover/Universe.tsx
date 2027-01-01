"use client";
import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useCall, type Artist } from "@/lib/explore";
import { useStudio } from "@/lib/store";
import { Face } from "./Radar";
const HUES = ["#c084fc", "#f472b6", "#38bdf8", "#34d399", "#fbbf24", "#fb7185", "#818cf8", "#2dd4bf", "#fb923c"];
type Star = Artist & { x: number; y: number; r: number; hue: string };
// Every member is a star. Same genre sits together, follows pull stars closer, and more followers makes a bigger one.
function place(stars: Artist[], links: [string, string][]): Star[] {
  const groups = Array.from(new Set(stars.map((s) => s.genres[0] ?? ""))), l: Star[] = stars.map((s, i) => { const g = groups.indexOf(s.genres[0] ?? ""), a = (g / groups.length) * Math.PI * 2, b = i * 2.4, d = 30 + 9 * Math.sqrt(i); return { ...s, x: 500 + Math.cos(a) * (groups.length > 1 ? 250 : 0) + Math.cos(b) * d, y: 350 + Math.sin(a) * (groups.length > 1 ? 170 : 0) + Math.sin(b) * d, r: 7 + Math.min(16, 3 * Math.sqrt(s.followers)), hue: s.genres[0] ? HUES[g % HUES.length] : "#cbd5e1" }; }), at = new Map(l.map((s) => [s.id, s]));
  for (let n = 0; n < 90; n++) { links.forEach(([a, b]) => { const p = at.get(a)!, q = at.get(b)!, dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, d - 90) * 0.01; p.x += (dx / d) * f; p.y += (dy / d) * f; q.x -= (dx / d) * f; q.y -= (dy / d) * f; });
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const p = l[i], q = l[j], dx = q.x - p.x || 0.1, dy = q.y - p.y || 0.1, d = Math.hypot(dx, dy), min = p.r + q.r + 26; if (d < min) { const f = (min - d) / 2 / d; p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f; } } l.forEach((s) => { s.x = Math.min(960, Math.max(40, s.x)); s.y = Math.min(655, Math.max(35, s.y)); }); }
  return l;
}
export default function Universe() {
  const { data, note } = useCall<{ stars: Artist[]; links: [string, string][] }>("universe"), [pick, setPick] = useState(""), [zoom, setZoom] = useState(1), stars = useMemo(() => (data ? place(data.stars, data.links) : []), [data]), at = new Map(stars.map((s) => [s.id, s])), who = at.get(pick), w = 1000 / zoom, h = 700 / zoom, cx = who?.x ?? 500, cy = who?.y ?? 350, x = Math.min(1000 - w, Math.max(0, cx - w / 2)), y = Math.min(700 - h, Math.max(0, cy - h / 2)), genres = Array.from(new Map(stars.filter((s) => s.genres[0]).map((s) => [s.genres[0], s.hue])));
  const mine = useStudio((s) => s.me.name);
  return <div className="space-y-4"><p className="text-slate-300">Every star is a Musi member. Lines join people who follow each other, and bigger stars have more followers. Press one to meet them.</p><p role="status" className="empty:hidden">{note}</p>
    {!!stars.length && <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[#07050f]"><svg viewBox={`${x} ${y} ${w} ${h}`} className="block w-full max-sm:aspect-square" preserveAspectRatio="xMidYMid slice" role="group" aria-label={`Map of ${stars.length} members`}>{data!.links.map(([a, b]) => { const p = at.get(a)!, q = at.get(b)!, hot = pick === a || pick === b; return <line key={a + b} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={hot ? "#fff" : "#8b7bb5"} strokeOpacity={hot ? 0.8 : 0.3} strokeWidth={hot ? 2 : 1} />; })}
      {stars.map((s) => <g key={s.id} role="button" tabIndex={0} aria-label={s.name} aria-pressed={pick === s.id} className="cursor-pointer" onClick={() => setPick(s.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick(s.id); } }}><circle cx={s.x} cy={s.y} r={s.r + 12} fill={s.hue} opacity={pick === s.id ? 0.4 : 0.13} /><circle cx={s.x} cy={s.y} r={s.r} fill={s.hue} /><text x={s.x} y={s.y + s.r + 17} textAnchor="middle" fill="#e2e8f0" fontSize={13}>{s.name.length > 16 ? `${s.name.slice(0, 15)}…` : s.name}{s.name === mine ? " (you)" : ""}</text></g>)}</svg>
      <div className="absolute right-3 top-3 flex gap-2"><button aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom - 0.5))} className="rounded-full bg-black/70 p-2.5 disabled:opacity-40"><Minus size={18} /></button><button aria-label="Zoom in" disabled={zoom >= 4} onClick={() => setZoom(Math.min(4, zoom + 0.5))} className="rounded-full bg-black/70 p-2.5 disabled:opacity-40"><Plus size={18} /></button></div></div>}
    {!!genres.length && <p className="flex flex-wrap gap-x-4 gap-y-1">{genres.map(([g, c]) => <span key={g} className="flex items-center gap-2"><i className="h-3 w-3 rounded-full" style={{ background: c }} />{g}</span>)}</p>}{who && <Face a={who}><p className="text-slate-400">{who.followers} {who.followers === 1 ? "follower" : "followers"}</p></Face>}</div>;
}
