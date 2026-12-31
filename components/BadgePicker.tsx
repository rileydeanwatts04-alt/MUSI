"use client";
import { Badge } from "./Badges";
import { BADGES, label } from "@/lib/badges";
import { COUNTRIES } from "@/lib/vision";
export default function BadgePicker({ list, onChange }: { list: string[]; onChange: (next: string[]) => void }) {
  const chip = (b: string) => { const on = list.includes(b); return <button key={b} aria-label={label(b)} aria-pressed={on} onClick={() => onChange(on ? list.filter((x) => x !== b) : [...list, b])} className={`inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${on ? "bg-purple/30 ring-2 ring-purple" : "bg-white/[.06] text-slate-400"}`}><Badge id={b} size={24} />{label(b)}</button>; }, extra = list.filter((b) => !BADGES.includes(b));
  return <div className="w-full space-y-3 py-2"><div className="flex flex-wrap gap-2">{BADGES.map(chip)}</div><div className="flex flex-wrap items-center gap-2"><label className="font-semibold">Country badge <select className="ml-2 max-w-[60vw] rounded-xl bg-line px-3 py-2 font-normal" value="" onChange={(e) => { const b = `country-${e.target.value}`; if (!list.includes(b)) onChange([...list, b]); }}><option value="" disabled>Add a country</option>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>{extra.map(chip)}</div></div>;
}
