"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AudioLines, Camera, CalendarPlus, MicVocal, PenLine, Plus, Radio, X } from "lucide-react";
import { useStories } from "@/lib/stories";
const MAKE = [["post", "Post", "Words, photo, video or song", PenLine, "#7c3aed"], ["story", "Story", "Gone in 24 hours", Camera, "#db2777"], ["/live", "Go live", "Play to whoever’s on", Radio, "#dc2626"], ["/sing", "Sing", "Pick a karaoke song", MicVocal, "#0e7490"], ["/gigs", "List a gig", "Put your show on the map", CalendarPlus, "#c2410c"], ["/collaborate", "Start a collab", "Find who your song’s missing", AudioLines, "#15803d"]] as const;
// One button for everything you can make.
export default function Create({ side }: { side?: boolean }) {
  const [on, setOn] = useState(false), router = useRouter(), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (on) box.current?.querySelector<HTMLElement>("button")?.focus(); }, [on]);
  const shut = () => { setOn(false); btn.current?.focus(); };
  const go = (k: string) => { setOn(false); if (k === "story") return useStories.setState({ adding: true }); router.push(k === "post" ? "/community" : k); if (k !== "post") return;
    let n = 0; const t = setInterval(() => { const a = document.querySelector<HTMLTextAreaElement>('textarea[aria-label="New post"]'); if (a) { a.scrollIntoView({ block: "center" }); a.focus(); } if (a || ++n > 30) clearInterval(t); }, 100); };
  return <>{side ? <button ref={btn} aria-haspopup="dialog" aria-expanded={on} title="Create" onClick={() => setOn(true)} className="mb-4 flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#9333ea] to-[#db2777] py-3 text-[15px] font-bold text-white shadow-lg shadow-purple/20"><Plus size={22} /><span className="hidden lg:inline">Create</span></button>
    : <button ref={btn} aria-label="Create" aria-haspopup="dialog" aria-expanded={on} onClick={() => setOn(true)} className="grid flex-1 place-items-center"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[#9333ea] to-[#db2777] text-white shadow-lg shadow-purple/30"><Plus size={26} /></span></button>}
    {on && <div className="fixed inset-0 z-[84] flex items-end justify-center bg-black/70 md:items-center md:p-6" onClick={shut}><div ref={box} role="dialog" aria-modal aria-label="Create" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && shut()} className="sheet w-full max-w-xl space-y-4 rounded-t-[32px] border border-line bg-[#171223] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-left text-sm md:rounded-[32px] md:p-7"><header className="flex items-center justify-between"><h2 className="text-2xl font-extrabold">What are you making?</h2><button aria-label="Close" className="order-last grid h-11 w-11 place-items-center rounded-full bg-line" onClick={shut}><X size={20} /></button></header>
      <div className="grid grid-cols-2 gap-3">{MAKE.map(([k, n, what, Icon, c]) => <button key={k} onClick={() => go(k)} className="flex flex-col items-start gap-3 rounded-[24px] bg-white/5 p-4 text-left hover:bg-white/10"><span className="grid h-12 w-12 place-items-center rounded-2xl text-white" style={{ background: c }}><Icon size={24} /></span><span><b className="block text-base">{n}</b><span className="text-slate-300">{what}</span></span></button>)}</div></div></div>}</>;
}
