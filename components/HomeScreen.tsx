"use client";
import { useEffect, useRef, useState } from "react";
import { Share, SquarePlus, X } from "lucide-react";
import { web } from "@/lib/phone";
import { inside, outside } from "@/lib/allow";
type Prompt = Event & { prompt: () => Promise<void> };
// Shows people on a phone how to put Musi on their home screen. Never shown once it's there, or on a computer.
export default function HomeScreen() {
  const [show, setShow] = useState<"" | "iphone" | "other" | "ask" | "inside">(""), [ask, setAsk] = useState<Prompt | null>(null), ready = useRef(false);
  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean }, apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (!web() || nav.standalone || matchMedia("(display-mode: standalone)").matches || !(apple || /Android/.test(navigator.userAgent))) return;
    try { if (Date.now() - Number(localStorage.getItem("musi-home-later") || 0) < 14 * 864e5) return; } catch {}
    const got = (e: Event) => { e.preventDefault(); ready.current = true; setAsk(e as Prompt); setShow((s) => (s && s !== "inside" ? "ask" : s)); }, done = () => setShow("");
    addEventListener("beforeinstallprompt", got); addEventListener("appinstalled", done);
    // Waits until the terms are agreed, so it never covers the box people need to tick.
    const agreed = () => { try { return localStorage.getItem("musi-terms") === "1"; } catch { return true; } }, t = setInterval(() => { if (agreed()) { clearInterval(t); setShow((s) => s || (inside() ? "inside" : ready.current ? "ask" : apple ? "iphone" : "other")); } }, 3000);
    return () => { clearInterval(t); removeEventListener("beforeinstallprompt", got); removeEventListener("appinstalled", done); };
  }, []);
  if (!show) return null;
  const later = () => { try { localStorage.setItem("musi-home-later", String(Date.now())); } catch {} setShow(""); };
  return <section aria-label="Add Musi to your home screen" className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[120] mx-auto flex max-w-md items-start gap-3 rounded-[24px] border border-purple/50 bg-[#1d1730] p-4 shadow-2xl"><img src="/icons/192.png" alt="" className="h-12 w-12 rounded-xl" />
    <div className="min-w-0 flex-1 space-y-2"><b className="block text-base">{show === "inside" ? "Open Musi in your browser" : "Put Musi on your home screen"}</b>{show === "inside" ? <><p className="text-slate-200">You’re inside {inside()}. Calls, singing and alerts work better in your normal browser.</p><a href={outside()} className="inline-block rounded-full bg-purple px-5 py-2 font-semibold">Open in my browser</a><p className="text-sm text-slate-300">Nothing happening? Tap <b>•••</b> at the top, then <b>Open in browser</b>.</p></> : show === "ask" ? <button className="rounded-full bg-purple px-5 py-2 font-semibold" onClick={() => { ask?.prompt(); setShow(""); }}>Add Musi</button> : show === "iphone" ? <p className="text-slate-200">Tap <Share size={17} className="mx-0.5 inline align-[-3px]" aria-hidden /><b>Share</b>, then <SquarePlus size={17} className="mx-0.5 inline align-[-3px]" aria-hidden /><b>Add to Home Screen</b>. Then open Musi from there and sign in.</p> : <p className="text-slate-200">Tap your browser’s <b>⋮</b> menu, then <b>Add to Home screen</b>.</p>}</div>
    <button aria-label="Not now" className="p-1 text-slate-400" onClick={later}><X size={20} /></button></section>;
}
