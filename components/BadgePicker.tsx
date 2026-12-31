"use client";
import { Badge } from "./Badges";
import { BADGES, label } from "@/lib/badges";
export default function BadgePicker({ list, onChange }: { list: string[]; onChange: (next: string[]) => void }) {
  return <div className="flex w-full flex-wrap gap-2 py-2">{BADGES.map((b) => { const on = list.includes(b); return <button key={b} aria-label={label(b)} aria-pressed={on} onClick={() => onChange(on ? list.filter((x) => x !== b) : [...list, b])} className={`inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${on ? "bg-purple/30 ring-2 ring-purple" : "bg-white/[.06] text-slate-400"}`}><Badge id={b} size={24} />{label(b)}</button>; })}</div>;
}
