"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AudioLines, Camera, CalendarPlus, MicVocal, PenLine, Plus, Radio, X } from "lucide-react";
import { useStories } from "@/lib/stories";
const MAKE = [["post", "Post", "Words, photo, video or song", PenLine], ["story", "Story", "Gone in 24 hours", Camera], ["/live?go=1", "Go live", "Play to whoever’s on", Radio], ["/sing", "Sing", "Pick a karaoke song", MicVocal], ["/gigs", "List a gig", "Put your show on the map", CalendarPlus], ["/collaborate", "Start a collab", "Find who your song’s missing", AudioLines]] as const;
// Opens Community with the cursor ready in the post box.
export const newPost = (router: { push: (u: string) => void }) => { router.push("/community"); let n = 0; const t = setInterval(() => { const a = document.querySelector<HTMLTextAreaElement>('textarea[aria-label="New post"]'); if (a) { a.scrollIntoView({ block: "center" }); a.focus(); } if (a || ++n > 30) clearInterval(t); }, 100); };
// One button for everything you can make.
export default function Create({ side }: { side?: boolean }) {
  const [on, setOn] = useState(false), router = useRouter(), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (on) box.current?.querySelector<HTMLElement>("button")?.focus(); }, [on]);
  const shut = () => { setOn(false); btn.current?.focus(); };
  const go = (k: string) => { setOn(false); if (k === "story") return useStories.setState({ adding: true }); if (k === "post") newPost(router); else router.push(k); };
  return <>{side ? <button ref={btn} aria-haspopup="dialog" aria-expanded={on} title="Create" onClick={() => setOn(true)} className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-purple py-3 font-bold text-white"><Plus size={20} /><span className="hidden lg:inline">Create</span></button>
    : <button ref={btn} aria-label="Create" aria-haspopup="dialog" aria-expanded={on} onClick={() => setOn(true)} className="press flex min-w-0 flex-col items-center gap-1 text-[11px] font-semibold text-slate-200"><span className="glow -mt-5 grid h-[52px] w-[52px] place-items-center rounded-full bg-purple text-white"><Plus size={28} /></span><span aria-hidden>Create</span></button>}
    {on && <div className="fixed inset-0 z-[84] flex items-end justify-center bg-black/70 md:items-center md:p-6" onClick={shut}><div ref={box} role="dialog" aria-modal aria-label="Create" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && shut()} className="sheet w-full max-w-md rounded-t-3xl border-t border-[#3a2564] bg-[#0f0919] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-5 text-left md:rounded-2xl"><header className="mb-2 flex items-center justify-between"><h2 className="text-3xl">Create</h2><button aria-label="Close" className="order-last -mr-2 grid h-11 w-11 place-items-center" onClick={shut}><X size={22} /></button></header>
      <div className="divide-y divide-line">{MAKE.map(([k, n, what, Icon]) => <button key={k} onClick={() => go(k)} className="flex w-full items-center gap-4 py-3.5 text-left"><Icon size={22} className="shrink-0 text-slate-400" /><span className="min-w-0"><b className="block text-base leading-tight">{n}</b><span className="text-slate-400">{what}</span></span></button>)}</div></div></div>}</>;
}
