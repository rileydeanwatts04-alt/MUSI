"use client";
import { useEffect } from "react";
import { Plus } from "lucide-react";
import Avatar from "@/components/Avatar";
import { useStudio } from "@/lib/store";
import { useStories } from "@/lib/stories";
export const ring = (fresh: boolean) => (fresh ? "bg-gradient-to-tr from-[#f97316] via-[#ec4899] to-[#a855f7]" : "bg-white/25");
// The row of stories at the top of Home and Community. Yours is always first.
export default function Tray() {
  const { rings, load } = useStories(), me = useStudio((s) => s.me), mine = rings.find((r) => r.mine), rest = rings.filter((r) => !r.mine);
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 60000); return () => clearInterval(t); }, [load]);
  const face = "grid h-[76px] w-[76px] place-items-center rounded-full p-[3px]", hole = "rounded-full border-[3px] border-[#0b0911]";
  return <section aria-label="Stories" className="flex gap-4 overflow-x-auto pb-1 text-center text-xs"><div className="relative w-20 shrink-0"><button aria-label={mine ? "Watch your story" : "Add to your story"} onClick={() => useStories.setState(mine ? { open: mine.id } : { adding: true })}><span className={`mx-auto ${face} ${mine ? ring(true) : "bg-white/10"}`}><span className={hole}><Avatar src={me.avatar} name={me.name || "You"} className="h-16 w-16 text-xl !ring-0" /></span></span><span className="mt-1 block w-20 truncate">Your story</span></button><button aria-label="Add to your story" onClick={() => useStories.setState({ adding: true })} className="absolute right-0 top-12 grid h-8 w-8 place-items-center rounded-full border-[3px] border-[#0b0911] bg-purple"><Plus size={16} strokeWidth={3} /></button></div>
    {rest.map((r) => <button key={r.id} aria-label={`${r.name}’s story${r.fresh ? ", new" : ""}`} className="w-20 shrink-0" onClick={() => useStories.setState({ open: r.id })}><span className={`mx-auto ${face} ${ring(!!r.fresh)}`}><span className={hole}><Avatar src={r.avatar || undefined} name={r.name} className="h-16 w-16 text-xl !ring-0" /></span></span><span className="mt-1 block w-20 truncate">{r.name}</span></button>)}</section>;
}
