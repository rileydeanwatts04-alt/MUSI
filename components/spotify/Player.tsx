"use client";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, X } from "lucide-react";
import { embedUrl, openUrl, useSpotify } from "@/lib/spotify";
// Spotify's own player. It sits above the menu on every page until you close it or play something else.
export default function Player() {
  const { now, stop } = useSpotify(), [tall, setTall] = useState(false);
  useEffect(() => {
    if (!now) return;
    const other = (e: Event) => { const m = e.target as HTMLMediaElement; if (m instanceof HTMLMediaElement && !m.muted) stop(); };
    document.addEventListener("play", other, true); return () => document.removeEventListener("play", other, true);
  }, [now, stop]);
  if (!now) return null;
  const list = now.kind !== "track", button = "flex items-center gap-1.5 rounded-full px-3 py-1.5 hover:bg-white/10";
  return <section aria-label="Spotify player" className="shrink-0 border-t border-white/5 bg-[#110e18] p-2 md:px-6">
    <div className="mx-auto max-w-3xl"><div className="flex items-center gap-1 pb-1 text-sm"><a href={openUrl(now)} target="_blank" rel="noopener noreferrer" className={`${button} mr-auto font-semibold`}><ExternalLink size={16} />{now.kind === "artist" ? "Follow on Spotify" : "Open in Spotify"}</a>
      {list && <button aria-expanded={tall} className={button} onClick={() => setTall(!tall)}>{tall ? <ChevronDown size={18} /> : <ChevronUp size={18} />}{tall ? "Smaller" : "All songs"}</button>}
      <button aria-label="Close Spotify" className={button} onClick={stop}><X size={18} /></button></div>
      <iframe key={`${now.kind}${now.id}`} title={now.title ? `${now.title} on Spotify` : "Spotify"} src={embedUrl(now)} width="100%" height={list && tall ? 352 : 152} style={{ border: 0, borderRadius: 12, display: "block", maxHeight: "50dvh" }} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" /></div></section>;
}
