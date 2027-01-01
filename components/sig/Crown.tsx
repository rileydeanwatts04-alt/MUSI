"use client";
import { useId } from "react";
// The crown for ULTRA and musiVISION.
export default function Crown({ className = "h-12 w-12", tone = "violet" }: { className?: string; tone?: "violet" | "pink" }) {
  const u = useId().replace(/:/g, ""), [a, b, c] = tone === "pink" ? ["#ffb0ec", "#ff5fc4", "#a21caf"] : ["#f3e3ff", "#a855f7", "#4c1d95"];
  return <svg viewBox="0 0 120 96" aria-hidden className={className} style={{ filter: `drop-shadow(0 6px 18px ${b}99)` }}><defs><linearGradient id={`a${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset=".5" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient><linearGradient id={`b${u}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={c} /><stop offset=".45" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient></defs>
    <path d="M14 26 34 46 60 10 86 46 106 26 96 74H24z" fill={`url(#a${u})`} stroke={a} strokeWidth="2.4" strokeLinejoin="round" /><path d="M60 10 34 46l7 28h19zM86 46l20-20-10 48H79z" fill="#fff" opacity=".14" /><path d="M22 74h76l-3 14H25z" fill={`url(#b${u})`} stroke={a} strokeWidth="2" strokeLinejoin="round" />{[[14, 24, 6], [60, 9, 7], [106, 24, 6]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill={`url(#a${u})`} stroke={a} strokeWidth="1.6" /><circle cx={x - 1.8} cy={y - 2} r={r * 0.28} fill="#fff" opacity=".85" /></g>)}<path d="m60 77 5 4-5 4-5-4z" fill={a} /></svg>;
}
