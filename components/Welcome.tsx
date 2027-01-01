"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Login from "@/components/Login";
// The first thing someone new sees, made like a gig poster. Agreeing to the terms happens in the form.
export default function Welcome({ agreed, onAgree }: { agreed: boolean; onAgree: () => void }) {
  const [form, setForm] = useState<"" | "new" | "in">(""), top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.scrollTo(0, 0); }, [form]);
  if (form) return <div ref={top} className="cosmos fixed inset-0 z-[100] overflow-y-auto"><div className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(4.5rem,env(safe-area-inset-top))]"><button className="flex w-fit items-center gap-2 py-2 font-semibold" onClick={() => setForm("")}><ArrowLeft size={18} />Back</button><Login start={form} agreed={agreed} onAgree={onAgree} /></div></div>;
  return <div ref={top} className="fixed inset-0 z-[100] overflow-y-auto bg-[#6521c9] text-white"><div className="relative flex min-h-full flex-col overflow-hidden px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-10 sm:pb-10">
    <img src="/wordmark.png" alt="Musi" className="relative w-28 sm:w-36" />
    <img src="/mascot/sing.svg" alt="" className="pointer-events-none absolute -right-[16vw] top-[max(4rem,7vh)] w-[66vw] max-w-[440px] md:-right-10 md:bottom-[-6vh] md:top-auto md:w-[46vw] md:max-w-[680px]" />
    <div className="relative mt-auto pt-[min(62vw,34vh)] md:pt-16"><h1 className="!leading-[.94] text-[min(20vw,13vh)] md:whitespace-nowrap md:text-[min(9.6vw,18vh)]"><span className="block">Make music.</span><span className="block">Find your people.</span></h1>
      <p className="mt-5 max-w-md text-lg leading-snug">Share your songs, meet musicians, sing karaoke and find gigs near you. It’s free to join.</p>
      <div className="mt-6 flex max-w-md flex-col gap-3 sm:flex-row"><button className="flex-1 rounded-lg bg-white px-6 py-3.5 text-base font-bold text-[#3c0f80]" onClick={() => setForm("new")}>Create your account</button><button className="rounded-lg border-2 border-white/70 px-6 py-3 text-base font-bold" onClick={() => setForm("in")}>Sign in</button></div></div>
  </div></div>;
}
