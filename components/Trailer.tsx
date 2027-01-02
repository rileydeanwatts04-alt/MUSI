"use client";
import { useEffect, useRef, useState } from "react";
import { Play, Volume2, X } from "lucide-react";
const SITE = "https://rileydeanwatts04-alt.github.io/MUSI/";
// The official trailer: upright on phones, wide on computers. It streams from the website, so the app stays small.
export default function Trailer({ onDone, first = false }: { onDone: () => void; first?: boolean }) {
  const [tall] = useState(() => matchMedia("(orientation: portrait)").matches), [quiet, setQuiet] = useState(false), [wait, setWait] = useState(false), [ready, setReady] = useState(false), v = useRef<HTMLVideoElement>(null), name = tall ? "trailer-app-tall" : "trailer-app-wide", over = useRef(false), end = () => { if (over.current) return; over.current = true; onDone(); };
  useEffect(() => {
    const x = v.current; if (!x) return; document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((a) => { if (a !== x && !a.srcObject) a.pause(); });
    // Some phones and browsers only allow sound after a tap. Then it starts silently with a button for the sound.
    x.play().catch(() => { x.muted = true; setQuiet(true); x.play().catch(() => setWait(true)); });
    // With no internet, or a very slow one, the app opens without it.
    const t = first ? setTimeout(() => { if (x.readyState < 3) end(); }, 7000) : undefined, key = (e: KeyboardEvent) => { if (e.key === "Escape") end(); }; addEventListener("keydown", key); return () => { clearTimeout(t); removeEventListener("keydown", key); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div role="dialog" aria-modal aria-label="The Musi trailer" data-trailer className="fixed inset-0 z-[210] grid place-items-center bg-black"><video ref={v} src={`${SITE}${name}.mp4`} poster={`${SITE}${name}.jpg`} playsInline preload="auto" aria-label="The Musi trailer. It has words on screen and music, and nobody speaks." className="h-full w-full object-contain" onEnded={end} onError={end} onPlaying={() => setReady(true)} onClick={() => { const x = v.current!; if (quiet) { x.muted = false; setQuiet(false); } else if (x.paused) x.play().catch(() => {}); }} />
    {!ready && !wait && <p role="status" className="pointer-events-none absolute text-slate-300">Loading the trailer…</p>}{wait && <button autoFocus className="press absolute flex items-center gap-2 rounded-full bg-purple px-8 py-4 text-lg font-bold" onClick={() => { const x = v.current!; x.muted = false; setQuiet(false); setWait(false); x.play().catch(end); }}><Play fill="currentColor" size={20} />Watch the trailer</button>}
    {quiet && !wait && <button className="press absolute bottom-[max(2rem,env(safe-area-inset-bottom))] left-5 flex items-center gap-2 rounded-full bg-white px-5 py-3 font-bold text-black" onClick={() => { v.current!.muted = false; setQuiet(false); }}><Volume2 size={19} />Turn sound on</button>}
    <button autoFocus={!wait} className="press absolute right-4 top-[max(1rem,env(safe-area-inset-top))] flex items-center gap-1.5 rounded-full bg-black/60 px-5 py-3 font-semibold ring-1 ring-white/25" onClick={end}>{first ? "Skip" : "Close"}<X size={18} /></button></div>;
}
