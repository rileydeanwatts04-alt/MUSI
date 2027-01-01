"use client";
import { useEffect, useState } from "react";
import { RotateCw, WifiOff } from "lucide-react";
// Two small things for phones: pull down at the top of a page to refresh it, and a note when the internet drops out.
export default function Pull() {
  const [y, setY] = useState(0), [off, setOff] = useState(false), [going, setGoing] = useState(false);
  useEffect(() => { const look = () => setOff(!navigator.onLine); look(); addEventListener("online", look); addEventListener("offline", look); return () => { removeEventListener("online", look); removeEventListener("offline", look); }; }, []);
  useEffect(() => {
    if (!matchMedia("(pointer: coarse)").matches) return; const box = document.getElementById("content"); if (!box) return; let from: [number, number] | null = null, now = 0;
    // Never refreshes over something that would be lost: music, a call, a recording or half-written words.
    const busy = (t: Element) => /\/(studio|live|sing|play|scan|messages|groups|vision)/.test(location.pathname) || !!t.closest("canvas,input,textarea,select,[role=dialog],[role=slider],.leaflet-container,.maplibregl-map") || !!document.querySelector("[data-playing],[data-call],[role=dialog]") || Array.from(document.querySelectorAll<HTMLMediaElement>("audio,video")).some((m) => !m.paused && !m.muted) || Array.from(box.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("textarea,input:not([type]),input[type=text]")).some((x) => x.value.trim());
    const start = (e: TouchEvent) => { from = e.touches.length === 1 && box.scrollTop <= 0 && !busy(e.target as Element) ? [e.touches[0].clientX, e.touches[0].clientY] : null; };
    const move = (e: TouchEvent) => { if (!from) return; const dx = Math.abs(e.touches[0].clientX - from[0]), dy = e.touches[0].clientY - from[1]; if (box.scrollTop > 0 || (now === 0 && dx > Math.abs(dy))) { from = null; now = 0; return setY(0); } now = Math.max(0, Math.min(110, dy * 0.5)); setY(now > 8 ? now : 0); };
    const end = () => { if (from && now > 70) { setGoing(true); setTimeout(() => location.reload(), 150); } else setY(0); from = null; now = 0; };
    box.addEventListener("touchstart", start, { passive: true }); box.addEventListener("touchmove", move, { passive: true }); box.addEventListener("touchend", end); box.addEventListener("touchcancel", end);
    return () => { box.removeEventListener("touchstart", start); box.removeEventListener("touchmove", move); box.removeEventListener("touchend", end); box.removeEventListener("touchcancel", end); };
  }, []);
  return <>{off && <p role="status" className="mx-3 mt-2 flex items-center gap-3 rounded-2xl bg-amber-300 px-4 py-2.5 font-semibold text-black"><WifiOff size={18} className="shrink-0" />You’re offline. Musi will catch up when you’re back.</p>}
    {y > 0 && <div aria-hidden className="pointer-events-none fixed inset-x-0 z-[70] flex justify-center" style={{ top: `calc(${y}px + env(safe-area-inset-top))`, opacity: Math.min(1, y / 60) }}><span className={`grid h-11 w-11 place-items-center rounded-full shadow-xl ${y > 70 ? "bg-purple" : "bg-[#2a1d45]"}`}><RotateCw size={20} className={going ? "animate-spin" : ""} style={going ? undefined : { transform: `rotate(${y * 3}deg)` }} /></span></div>}</>;
}
