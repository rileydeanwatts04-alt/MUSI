"use client";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { ArrowDown, Heart, Send, X } from "lucide-react";
import Avatar from "@/components/Avatar";
import Report, { type Flag } from "@/components/Report";
import { rpc, type Said } from "@/lib/live";
import { useFaces, useKeyboard, type Beat } from "@/lib/livephone";
// The pieces a full-screen live on a phone is made of. Used when you watch and when you host.
export const SHADE = "[text-shadow:0_1px_3px_rgb(0_0_0/.85)]";
export function Round({ name, on, red, onClick, children, label }: { name: string; on?: boolean; red?: boolean; label?: string; onClick: () => void; children: ReactNode }) {
  return <button aria-label={name} aria-pressed={on} onClick={onClick} className={`press flex w-14 flex-col items-center gap-1 text-[11px] font-semibold ${SHADE}`}><span className={`grid h-12 w-12 place-items-center rounded-full ${red ? "bg-red-600" : "bg-black/45"}`}>{children}</span>{label}</button>;
}
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); return () => was?.focus?.({ preventScroll: true }); }, []);
  return <div className="absolute inset-0 z-30 flex items-end bg-black/50" onClick={onClose}><div ref={box} tabIndex={-1} role="dialog" aria-modal aria-label={title} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && onClose()} className="sheet max-h-[75dvh] w-full space-y-4 overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#3a2564] bg-[#0f0919] px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 outline-none"><header className="flex items-center justify-between gap-3"><h2 className="min-w-0 break-words text-xl font-bold">{title}</h2><button aria-label="Close" className="-mr-2 grid h-11 w-11 shrink-0 place-items-center" onClick={onClose}><X size={22} /></button></header>{children}</div></div>;
}
export const Row = ({ children, onClick, red }: { children: ReactNode; red?: boolean; onClick: () => void }) => <button onClick={onClick} className={`press flex min-h-12 w-full items-center gap-4 rounded-2xl bg-white/5 px-4 text-left font-semibold ${red ? "text-red-300" : ""}`}>{children}</button>;
export function Hearts({ beats }: { beats: Beat[] }) {
  return <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">{beats.map((b) => b.y === null ? <Heart key={b.id} size={30} className="beat absolute bottom-20 right-5 fill-current" style={{ color: b.c, animationDelay: `${b.d}ms`, ["--sway" as string]: `${((b.id * 37) % 70) - 50}px` }} /> : <Heart key={b.id} size={84} className="beat-big absolute fill-current" style={{ color: b.c, left: b.x - 42, top: b.y - 60, ["--turn" as string]: `${((b.id * 29) % 50) - 25}deg` }} />)}</div>;
}
export type Line = Said & { note?: boolean };
// Chat on top of the video, and the box to type in. It rides up with the keyboard.
export function Talk({ live, list, me, host, boss, off, wide, buttons, onRemove, onGone, toast, setToast }: { live: string; list: Line[]; me?: string; host?: boolean; boss?: boolean; off?: boolean; wide?: boolean; buttons: ReactNode; toast: string; setToast: (s: string) => void; onRemove?: (id: string, name: string) => unknown; onGone: (id: string) => void }) {
  const [text, setText] = useState(""), [pick, setPick] = useState<Said | null>(null), [flag, setFlag] = useState<Flag | null>(null), [down, setDown] = useState(true), [typing, setTyping] = useState(false), box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), kb = useKeyboard(), faces = useFaces(list.map((m) => m.author)), quiet = off && !host && !boss;
  useEffect(() => { if (down && box.current) box.current.scrollTop = box.current.scrollHeight; }, [list.length, down, kb]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 4000); return () => clearTimeout(t); }, [toast, setToast]);
  useEffect(() => { if (quiet) setTyping(false); }, [quiet]);
  const say = async () => { const words = text.trim(); if (!words) return; setText(""); setDown(true); try { await rpc("live_say", { l: live, words }); } catch (x) { setText(words); setToast((x as Error).message); } };
  return <>
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]" style={kb ? { bottom: kb, paddingBottom: 8 } : undefined}>
      <div className="relative w-[82%] max-w-md"><div ref={box} role="log" aria-label="Live chat" onScroll={(e) => { const b = e.currentTarget; setDown(b.scrollHeight - b.scrollTop - b.clientHeight < 40); }} className={`talk pointer-events-auto flex flex-col gap-2 overflow-y-auto overscroll-contain pt-8 ${wide && !kb ? "max-h-[46dvh]" : "max-h-[34dvh]"}`}>
        <p className={`text-sm text-white/85 ${SHADE}`}>Welcome! Be kind, and keep your address, number and school to yourself.</p>
        {list.slice(-80).map((m) => m.note ? <p key={m.id} className={`text-sm text-white/75 ${SHADE}`}><b>{m.name}</b> {m.body}</p> : <button key={m.id} aria-label={`${m.name}: ${m.body}. More`} className={`flex items-start gap-2 text-left ${SHADE}`} onClick={() => setPick(m)}><Avatar src={faces[m.author] || undefined} name={m.name} className="h-8 w-8 text-sm" /><span className="min-w-0 break-words leading-snug"><b className="block text-[13px] text-white/75">{m.name}</b>{m.body}</span></button>)}</div>
        {!down && <button className="pointer-events-auto absolute bottom-1 left-0 flex min-h-9 items-center gap-1 rounded-full bg-white px-4 text-sm font-semibold text-black" onClick={() => setDown(true)}><ArrowDown size={15} />Newest</button>}</div>
      <p role="status" className="mt-2 w-fit max-w-full rounded-xl bg-black/75 px-3 py-2 font-semibold empty:hidden">{toast}</p>
      {typing && <div className="pointer-events-auto mt-2 flex gap-1">{["🔥", "👏", "🎸", "🎤", "😂", "❤️", "🎶"].map((e) => <button key={e} aria-label={`Add ${e}`} className="grid h-11 min-w-0 flex-1 place-items-center rounded-xl bg-black/50 text-2xl" onPointerDown={(x) => x.preventDefault()} onClick={() => setText((t) => (t + e).slice(0, 200))}>{e}</button>)}</div>}
      <form className="pointer-events-auto mt-2 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); say(); }}>
        {quiet ? <p className="flex min-h-12 min-w-0 flex-1 items-center rounded-full bg-black/45 px-4 text-white/75">Chat is off</p> : <input ref={input} aria-label="Chat message" enterKeyHint="send" autoComplete="off" maxLength={200} placeholder="Say something" value={text} onChange={(e) => setText(e.target.value)} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} className="!h-12 min-w-0 flex-1 !rounded-full !border-white/15 !bg-black/45 !px-4 !text-base placeholder:text-white/70" />}
        {(typing || text.trim()) && !quiet ? <button aria-label="Send" disabled={!text.trim()} onPointerDown={(e) => e.preventDefault()} className="press grid h-12 w-12 shrink-0 place-items-center rounded-full bg-purple disabled:opacity-50"><Send size={20} /></button> : buttons}
      </form></div>
    {pick && <Sheet title={pick.name} onClose={() => setPick(null)}><p className="break-words text-slate-300">{pick.body}</p><div className="space-y-2">
      {pick.author !== me && !quiet && <Row onClick={() => { setText(`@${pick.name} `); setPick(null); setTimeout(() => input.current?.focus(), 50); }}>Reply</Row>}
      <Link href={`/user?id=${pick.author}`} target="_blank" className="flex min-h-12 items-center rounded-2xl bg-white/5 px-4 font-semibold">See profile</Link>
      {(onRemove || pick.author === me) && <Row onClick={() => { const m = pick; setPick(null); rpc("live_unsay", { m: m.id }).then(() => onGone(m.id)).catch((x) => setToast((x as Error).message)); }}>Delete message</Row>}
      {pick.author !== me && <Row red onClick={() => { setFlag({ kind: "livechat", id: pick.id, name: `${pick.name}’s message` }); setPick(null); }}>Report message</Row>}
      {onRemove && pick.author !== me && <Row red onClick={() => { const m = pick; setPick(null); onRemove(m.author, m.name); }}>Remove {pick.name} from this live</Row>}</div></Sheet>}
    {flag && <Report item={flag} onClose={(n) => { setFlag(null); setToast(n); }} />}</>;
}
// Fills the screen with an upright video. A sideways one sits near the top, with the chat underneath.
export function useShape(video: RefObject<HTMLVideoElement>, again: unknown) {
  const [wide, set] = useState(false), [side, setSide] = useState(false);
  useEffect(() => { const v = video.current; if (!v) return; const f = () => { if (!v.videoWidth) return; const w = v.videoWidth > v.videoHeight; set(w && innerHeight > innerWidth); setSide(!w && innerWidth > innerHeight); }; f(); v.addEventListener("loadedmetadata", f); v.addEventListener("resize", f); addEventListener("resize", f); return () => { v.removeEventListener("loadedmetadata", f); v.removeEventListener("resize", f); removeEventListener("resize", f); }; }, [video, again]);
  return { wide, fit: wide ? "absolute inset-x-0 top-[calc(env(safe-area-inset-top)+8.5rem)] w-full" : `absolute inset-0 h-full w-full ${side ? "object-contain" : "object-cover"}` };
}
export const STAGE = "fixed inset-0 z-[89] select-none overflow-hidden bg-black text-white";
