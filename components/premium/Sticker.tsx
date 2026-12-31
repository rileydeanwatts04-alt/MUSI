"use client";
import { useState } from "react";
import Link from "next/link";
import { Sticker as Icon } from "lucide-react";
import { STICKERS, usePremium } from "@/lib/premium";
export const Sticker = ({ id, size = 96 }: { id: string; size?: number }) => <img src={`/mascot/${id}.svg`} alt={`${id} sticker`} width={size} height={size} className="stk object-contain" style={{ width: size, height: size }} />;
// The button that opens the stickers. Without musi+ it explains what it is instead.
export default function StickerPicker({ onPick, label = "Stickers", up = true }: { onPick: (id: string) => void; label?: string; up?: boolean }) {
  const tier = usePremium((s) => s.tier), [open, setOpen] = useState(false);
  return <span className="relative inline-flex" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}><button type="button" aria-label={label} aria-expanded={open} className="rounded-full p-2 text-slate-300 hover:text-white" onClick={() => setOpen(!open)}><Icon size={20} /></button>
    {open && <span className={`glass absolute left-0 z-30 w-64 p-3 shadow-2xl ${up ? "bottom-full mb-2" : "top-full mt-2"}`}>{tier ? <span className="grid grid-cols-3 gap-1">{STICKERS.map((s) => <button key={s} type="button" aria-label={`${s} sticker`} className="grid place-items-center rounded-xl p-1 hover:bg-white/10" onClick={() => { setOpen(false); onPick(s); }}><Sticker id={s} size={64} /></button>)}</span>
      : <span className="block space-y-2 text-sm"><span className="flex"><Sticker id="yay" size={52} /><Sticker id="sing" size={52} /><Sticker id="wow" size={52} /></span><span className="block">Stickers come with musi+.</span><Link href="/premium" className="chip w-fit !bg-purple">See musi+</Link></span>}</span>}</span>;
}
