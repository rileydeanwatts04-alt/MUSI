"use client";
import { useEffect, useState } from "react";
import { GUIDES, open, useTour } from "@/lib/guide";

export default function Tutorials() {
  const topic = useTour((s) => s.topic);
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => { try { setDone(Object.keys(GUIDES).filter((k) => localStorage.getItem(`musi-done-${k}`))); } catch {} }, [topic]);
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="text-3xl font-bold">Tutorials</h1>
      <div className="grid gap-3 sm:grid-cols-2">{Object.entries(GUIDES).map(([k, g]) => (
        <button key={k} onClick={() => open(k)} className="glass flex items-center gap-3 p-3 text-left">
          <img src={`/mascot/${g.steps[0].face}.svg`} alt="" className="h-16 w-16 object-contain" />
          <span><b className="block">{g.title}</b><small className="text-slate-400">{done.includes(k) ? "✓ Completed" : `${g.steps.length} steps`}</small></span></button>))}</div>
    </main>
  );
}
