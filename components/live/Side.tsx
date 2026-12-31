"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { rpc, type Said } from "@/lib/live";
// Chat and hearts, used by the host and by everyone watching.
export default function Side({ live, list, hearts, host, onRemove }: { live: string; list: Said[]; hearts: number; host?: boolean; onRemove?: (id: string, name: string) => void }) {
  const [text, setText] = useState(""), [note, setNote] = useState(""), end = useRef<HTMLDivElement>(null), [mine, setMine] = useState(0);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [list.length]);
  return (
    <section className="glass flex h-[420px] flex-col p-4 lg:h-full"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Live chat</h2><span className="flex items-center gap-1 text-pink-400"><Heart size={16} className="fill-current" />{Math.max(hearts, mine)}</span></div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">{list.map((m) => <p key={m.id} className="group break-words"><Link href={`/user?id=${m.author}`} target="_blank" className="mr-2 font-semibold text-purple">{m.name}</Link>{m.body}{host && onRemove && <button className="ml-2 text-xs text-red-400 underline" onClick={() => onRemove(m.author, m.name)}>Remove</button>}</p>)}{!list.length && <p className="text-slate-400">Say hi!</p>}<div ref={end} /></div>
      <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const words = text.trim(); if (!words) return; setText(""); try { await rpc("live_say", { l: live, words }); setNote(""); } catch (x) { setText(words); setNote((x as Error).message); } }}><input aria-label="Chat message" maxLength={200} placeholder="Say something" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 rounded-full bg-line px-4" /><button className="rounded-full bg-purple px-4 font-semibold">Send</button>{!host && <button type="button" aria-label="Send a heart" className="rounded-full bg-pink-600 px-3" onClick={() => { setMine(Math.max(hearts, mine) + 1); rpc("live_heart", { l: live }).catch(() => {}); }}><Heart size={18} className="fill-white" /></button>}</form><p role="status" className="mt-1 text-purple empty:hidden">{note}</p></section>
  );
}
