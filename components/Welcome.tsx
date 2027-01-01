"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MapPin, MicVocal, Music2, UsersRound } from "lucide-react";
import Login from "@/components/Login";
const IN = [[Music2, "Share your songs", "Get likes, comments and honest feedback", "from-[#7c3aed] to-[#4c1d95]"], [UsersRound, "Meet musicians", "Chat, call and make songs together", "from-[#be185d] to-[#831843]"], [MicVocal, "Sing and play", "Karaoke, duets and daily music games", "from-[#0e7490] to-[#164e63]"], [MapPin, "Find gigs near you", "See what’s on, and list your own", "from-[#c2410c] to-[#7c2d12]"]] as const;
// The first thing someone new sees: what Musi is, then sign up or sign in. Agreeing to the terms happens in the form.
export default function Welcome({ agreed, onAgree }: { agreed: boolean; onAgree: () => void }) {
  const [form, setForm] = useState<"" | "new" | "in">(""), top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.scrollTo(0, 0); }, [form]);
  return <div ref={top} className="cosmos fixed inset-0 z-[100] overflow-y-auto"><div className="mx-auto flex min-h-full w-full max-w-5xl flex-col justify-center px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(4.5rem,env(safe-area-inset-top))]">
    {form ? <div className="mx-auto w-full max-w-sm"><button className="chip !px-5 !py-2.5" onClick={() => setForm("")}><ArrowLeft size={18} />Back</button><Login start={form} agreed={agreed} onAgree={onAgree} /></div>
      : <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14"><div className="space-y-5 text-center md:text-left"><div className="flex items-center justify-center gap-4 md:justify-start"><img src="/mascot/wave.svg" alt="" className="mascot h-24 md:h-32" /><img src="/wordmark.png" alt="Musi" className="w-40 md:w-52" /></div><h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">Make music. <span className="block">Find your people.</span></h1><p className="text-lg text-slate-200">The app for everyone who makes music, or just loves it. It’s free to join.</p>
          <div className="space-y-3"><button className="w-full rounded-full bg-purple px-8 py-4 text-lg font-bold" onClick={() => setForm("new")}>Create your account</button><button className="w-full rounded-full bg-white/10 px-8 py-4 text-lg font-semibold" onClick={() => setForm("in")}>I already have one</button></div></div>
        <ul className="grid grid-cols-2 gap-3">{IN.map(([Icon, n, what, c]) => <li key={n} className={`space-y-2 rounded-[24px] bg-gradient-to-br p-4 sm:p-5 ${c}`}><Icon size={28} /><b className="block text-lg leading-tight">{n}</b><span className="block text-sm text-white/85">{what}</span></li>)}</ul></div>}
  </div></div>;
}
