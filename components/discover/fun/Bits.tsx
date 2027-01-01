"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipForward } from "lucide-react";
import { Video, type Screen } from "@/components/sing/Bits";
import { type Hit } from "@/lib/hits";
import { pic } from "@/lib/fun";
export const Box = ({ title, about, colour = "#5b21b6", children }: { title: string; about?: string; colour?: string; children: React.ReactNode }) => <section className="min-w-0 space-y-4 rounded-[24px] p-5 text-white sm:p-7" style={{ background: `radial-gradient(90% 120% at 100% 0,${colour},transparent 70%),linear-gradient(150deg,${colour}99,#150f22 75%)` }}><div><h2 className="text-2xl font-extrabold">{title}</h2>{about && <p className="text-white/85">{about}</p>}</div>{children}</section>;
export const big = "rounded-full bg-white px-6 py-3 font-bold text-[#2e1065] disabled:opacity-50", soft = "rounded-full bg-black/40 px-5 py-3 font-semibold hover:bg-black/60";
// Plays a short list in YouTube's own player, one after another. Give it a new `n` to start again.
export function Player({ list, n = 0, onNow }: { list: Hit[]; n?: number; onNow?: (h: Hit) => void }) {
  const v = useRef<Screen>(null), [i, setI] = useState(0), [on, setOn] = useState(false), miss = useRef(0), now = useRef(onNow), h = list[i % list.length], key = list.map((x) => x.video).join() + n; now.current = onNow;
  useEffect(() => { setI(0); miss.current = 0; v.current?.load(list[0].video, 0, true); now.current?.(list[0]); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = () => { const k = (i + 1) % list.length; setI(k); v.current?.load(list[k].video, 0, true); now.current?.(list[k]); };
  return <div data-playing={on || undefined} className="space-y-3"><div className="mx-auto max-w-2xl"><Video ref={v} title="Music video from YouTube" onEnd={() => list.length > 1 && go()} onBad={() => { if (list.length > 1 && ++miss.current < 4) setTimeout(go, 900); }} onState={(p) => { setOn(p); if (p) miss.current = 0; }} /></div>
    <div className="flex items-center gap-3"><p className="mr-auto min-w-0"><b className="block break-words text-lg">{h.song}</b>{h.artist}</p><button aria-label={on ? "Pause" : "Play"} className="rounded-full bg-white p-3 text-[#2e1065]" onClick={() => (on ? v.current?.pause() : v.current?.play())}>{on ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>{list.length > 1 && <button aria-label="Next song" className="rounded-full bg-black/40 p-3" onClick={go}><SkipForward /></button>}</div>
    <p className="text-sm text-white/75">Official videos in YouTube’s player, sometimes with adverts. The artists aren’t connected to Musi. <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms</a></p></div>;
}
export const Cover = ({ h, className = "" }: { h: Hit; className?: string }) => <img src={pic(h)} alt="" loading="lazy" className={`aspect-video w-full bg-black/40 object-cover ${className}`} />;
export const Listen = ({ h, onPlay }: { h: Hit; onPlay: () => void }) => <button onClick={onPlay} className="group relative block w-full max-w-md overflow-hidden rounded-2xl text-left"><Cover h={h} /><span className="flex items-center gap-3 bg-black/50 p-4"><span className="rounded-full bg-white p-3 text-[#2e1065] transition group-hover:scale-110"><Play size={20} fill="currentColor" /></span><span className="min-w-0"><b className="block break-words text-lg">{h.song}</b>{h.artist}</span></span></button>;
