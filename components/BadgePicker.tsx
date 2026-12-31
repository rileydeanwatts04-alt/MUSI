"use client";
import { BADGES, label } from "@/lib/badges";
export default function BadgePicker({ list, onChange }: { list: string[]; onChange: (next: string[]) => void }) {
  return <div className="grid w-full grid-cols-4 gap-2 sm:grid-cols-8">{BADGES.map((b) => { const on = list.includes(b); return <button key={b} title={label(b)} aria-label={label(b)} aria-pressed={on} onClick={() => onChange(on ? list.filter((x) => x !== b) : [...list, b])} className={`rounded-xl p-1 ${on ? "bg-purple/30 ring-2 ring-purple" : "opacity-40"}`}><img src={`/badges/${b}.png`} alt="" className="mx-auto h-14 object-contain" /></button>; })}</div>;
}
