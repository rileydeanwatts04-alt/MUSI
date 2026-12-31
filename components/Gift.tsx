"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Gem } from "lucide-react";
import { useGift } from "@/lib/gift";
import { usePremium } from "@/lib/premium";
import { db } from "@/lib/supabase";
// The thank-you present for the first 10 people on Musi. It shows until it's been opened, and then never again.
export default function Gift() {
  const no = useGift((s) => s.no), [open, setOpen] = useState(false), router = useRouter(), first = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (no) first.current?.focus(); }, [no, open]);
  if (!no) return null;
  const unwrap = () => { setOpen(true); db!.rpc("founding_opened").then(() => {}); usePremium.getState().load(); }, done = (to?: string) => { useGift.setState({ no: 0 }); if (to) router.push(to); };
  return <div role="dialog" aria-modal aria-label="Here is a little gift from us" className="gift fixed inset-0 z-[110] grid place-items-center overflow-y-auto p-4 text-center"><div className="relative w-full max-w-xl space-y-6 py-8">
    {open ? <><div aria-hidden className="rain">{Array.from({ length: 44 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 11) * 0.09}s`, background: ["#fcd34d", "#f472b6", "#22d3ee", "#a78bfa", "#fff"][i % 5] }} />)}</div><div className="stk mx-auto grid h-36 w-36 place-items-center rounded-[36px] bg-gradient-to-br from-amber-100 via-amber-300 to-amber-600 text-[#2b1500]"><Gem size={78} strokeWidth={2} /></div><h2 className="text-4xl font-extrabold sm:text-6xl">musi ULTRA, for life</h2><p className="mx-auto max-w-md text-xl">You’re number {no} of the first 10 people on Musi. You’ll never pay for it. Thank you for being here at the start.</p><div className="flex flex-wrap justify-center gap-3"><button ref={first} className="rounded-full bg-white px-8 py-4 text-lg font-bold text-[#4c1d95]" onClick={() => done("/ultra")}>See what I’ve got</button><button className="rounded-full bg-black/35 px-8 py-4 text-lg font-semibold" onClick={() => done()}>Close</button></div></>
      : <><h2 className="text-4xl font-extrabold sm:text-6xl">Here is a little gift from us</h2><button aria-label="Open your gift" onClick={unwrap} className="box mx-auto block"><svg viewBox="0 0 300 300" width="280" height="280" aria-hidden><rect x="42" y="128" width="216" height="150" rx="16" fill="#db2777" /><rect x="42" y="128" width="216" height="34" fill="#9d174d" opacity=".5" /><rect x="128" y="128" width="44" height="150" fill="#fcd34d" /><g className="lid"><rect x="28" y="86" width="244" height="54" rx="14" fill="#f472b6" /><rect x="128" y="86" width="44" height="54" fill="#fde68a" /><path d="M150 86C120 20 50 24 60 62c6 24 56 26 90 24zM150 86c30-66 100-62 90-24-6 24-56 26-90 24z" fill="#fcd34d" stroke="#d97706" strokeWidth="5" strokeLinejoin="round" /><circle cx="150" cy="82" r="15" fill="#f59e0b" /></g></svg></button><button ref={first} className="rounded-full bg-white px-10 py-4 text-xl font-bold text-[#4c1d95]" onClick={unwrap}>Open it</button></>}</div></div>;
}
