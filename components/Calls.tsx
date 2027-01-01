"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize2, Mic, MicOff, Minimize2, Phone, PhoneOff, SwitchCamera, Video, VideoOff } from "lucide-react";
import Avatar from "@/components/Avatar";
import { devices, ringing, talk, type Beat, type Other } from "@/lib/call";
import { rpc } from "@/lib/live";
type Call = { id: string; other: Other; camera: boolean; way: "in" | "out"; on: boolean };
const round = "grid h-14 w-14 shrink-0 place-items-center rounded-full disabled:opacity-40";
// Sits on every page, so a call can come in anywhere and carries on while you look around.
export default function Calls() {
  const [call, setCall] = useState<Call | null>(null), [note, setNote] = useState(""), [mic, setMic] = useState(true), [cam, setCam] = useState(true), [theirs, setTheirs] = useState({ cam: false, mic: true }), [small, setSmall] = useState(false), [secs, setSecs] = useState(0), [busy, setBusy] = useState(false), [mirror, setMirror] = useState(true), [over, setOver] = useState(""), [relay, setRelay] = useState(false);
  const far = useRef<HTMLVideoElement>(null), near = useRef<HTMLVideoElement>(null), line = useRef<Awaited<ReturnType<typeof talk>> | null>(null), mine = useRef<MediaStream | null>(null), now = useRef<Call | null>(null), seen = useRef(""), got = useRef<MediaStream | null>(null);
  now.current = call;
  const show = useCallback((v: HTMLVideoElement | null, s: MediaStream | null) => { if (v && s) { if (v.srcObject !== s) v.srcObject = s; v.play().catch(() => {}); } }, []);
  const finish = useCallback((words = "") => { line.current?.close(); line.current = null; mine.current?.getTracks().forEach((t) => t.stop()); mine.current = got.current = null; setCall(null); setNote(""); setMic(true); setTheirs({ cam: false, mic: true }); setSmall(false); setSecs(0); setMirror(true); setBusy(false); setOver(words); if (words) setTimeout(() => setOver((o) => (o === words ? "" : o)), 5000); }, []);
  const begin = useCallback(async (c: Call) => {
    let l: Awaited<ReturnType<typeof talk>>; try { l = await talk(c.id, c.way === "out", mine.current!, { stream: (s) => { got.current = s; show(far.current, s); }, state: (s) => setNote(s === "connected" ? "" : s === "failed" || s === "disconnected" ? "Reconnecting…" : "Connecting…"), other: setTheirs }); } catch (e) { rpc("call_end", { c: c.id }).catch(() => {}); return finish((e as Error).message); }
    if (now.current?.id !== c.id) return l.close(); line.current = l;
    setCall({ ...c, on: true }); setNote("Connecting…"); try { await l.start(); } catch (e) { console.error("Call:", (e as Error).message); }
  }, [show, finish]);
  // Someone pressed a call button in Messages.
  useEffect(() => {
    const go = async (e: Event) => {
      if (now.current || mine.current) return; const { who, camera } = (e as CustomEvent<{ who: Other; camera: boolean }>).detail; setOver("");
      try { mine.current = await devices(camera); } catch { return setOver("Allow your microphone and camera to make calls."); }
      const real = !!mine.current.getVideoTracks().length; setCam(real);
      try { const id = await rpc<string>("call_start", { who: who.id, camera_: camera }); setCall({ id, other: who, camera, way: "out", on: false }); setNote("Ringing…"); } catch (x) { finish((x as Error).message); }
    };
    addEventListener("musi-call", go); return () => removeEventListener("musi-call", go);
  }, [finish]);
  // Listens for calls while there isn't one.
  useEffect(() => {
    if (call) return; let stop = false; const look = async () => { try { const x = await rpc<{ id: string; camera: boolean; who: string; name: string; avatar: string } | null>("call_mine", {}); if (!stop && x && x.id !== seen.current && !now.current && !mine.current) { setOver(""); setCam(x.camera); setCall({ id: x.id, other: { id: x.who, name: x.name, avatar: x.avatar }, camera: x.camera, way: "in", on: false }); } } catch {} };
    // Checks often while someone's using Musi, and less when they're not, to save battery. A call rings for 40 seconds, so none are missed.
    let t = 0, at = 0; const go = async () => { clearTimeout(t); at = Date.now(); await look(); if (!stop) { clearTimeout(t); t = window.setTimeout(go, document.hidden ? 15000 : document.hasFocus() ? 6000 : 10000); } }, back = () => { if (!document.hidden && Date.now() - at > 2000) go(); };
    go(); addEventListener("focus", back); document.addEventListener("visibilitychange", back); return () => { stop = true; clearTimeout(t); removeEventListener("focus", back); document.removeEventListener("visibilitychange", back); };
  }, [call]);
  const id = call?.id;
  useEffect(() => { if (id) rpc<{ relay: boolean }>("live_safety", {}).then((s) => setRelay(s.relay)).catch(() => {}); }, [id]);
  const on = !!call?.on, way = call?.way;
  useEffect(() => { if (id && !on) return ringing(way === "in"); }, [id, on, way]);
  useEffect(() => {
    if (!id) return; let stop = false, t = 0, misses = 0, n = 0;
    const step = async () => {
      const c = now.current; if (!c) return;
      try {
        // While it's ringing here, only look. Taking part starts when it's answered.
        if (c.way === "in" && !c.on) { const x = await rpc<{ id: string } | null>("call_mine", {}); if (!stop && x?.id !== c.id && !now.current?.on && !mine.current) return finish(`Missed call from ${c.other.name}`); }
        else {
          const x = await rpc<Beat>("call_tick", { c: c.id }); if (stop) return; misses = 0;
          if (x.status === "over") return finish(c.on ? "Call ended" : x.how === "declined" ? `${c.other.name} can’t talk right now` : `${c.other.name} didn’t answer`);
          if (x.status === "on" && !line.current && c.way === "out") await begin(c); if (x.signals.length || c.on) await line.current?.handle(x.signals);
        }
      } catch { if (++misses > 5 && !stop && c.on) setNote("Connection problem. Trying again…"); }
      if (!stop) t = window.setTimeout(step, ++n < 25 ? 1000 : 2500);
    };
    step(); return () => { stop = true; clearTimeout(t); };
  }, [id, on, begin, finish]);
  useEffect(() => { if (!on) return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [on]);
  useEffect(() => { show(near.current, mine.current); show(far.current, got.current); }, [call, cam, small, show]);
  useEffect(() => { const bye = () => { const c = now.current; if (c && (c.on || c.way === "out")) rpc("call_end", { c: c.id }).catch(() => {}); }; addEventListener("pagehide", bye); return () => { removeEventListener("pagehide", bye); bye(); line.current?.close(); mine.current?.getTracks().forEach((t) => t.stop()); }; }, []);
  if (!call) return over ? <p role="status" className="fixed left-1/2 top-5 z-[320] max-w-[90vw] -translate-x-1/2 rounded-full bg-[#24123f] px-6 py-3 text-center font-semibold shadow-2xl">{over}</p> : null;
  const { other } = call, face = <Avatar src={other.avatar || undefined} name={other.name} className={small ? "h-14 w-14 text-xl" : "h-32 w-32 text-5xl"} />;
  const answer = async (camera: boolean) => {
    setBusy(true); seen.current = call.id; try { mine.current = await devices(camera); } catch { setBusy(false); return setNote("Allow your microphone and camera, then press Answer again."); }
    setCam(!!mine.current.getVideoTracks().length); try { await rpc("call_answer", { c: call.id, yes: true }); await begin(call); setBusy(false); } catch (e) { finish((e as Error).message); } };
  const end = async () => { const c = call; seen.current = c.id; finish(c.on ? "Call ended" : ""); await rpc(c.way === "in" && !c.on ? "call_answer" : "call_end", c.way === "in" && !c.on ? { c: c.id, yes: false } : { c: c.id }).catch(() => {}); };
  const lens = async (live: boolean) => { setBusy(true); try { await line.current?.camera(live); setCam(live); } catch { setNote("Your camera didn’t start."); } setBusy(false); };
  if (call.way === "in" && !call.on) return <div role="alertdialog" data-call aria-modal aria-label={`${other.name} is calling`} className="fixed inset-0 z-[320] grid place-items-center overflow-y-auto bg-black/80 p-5"><div className="glass w-full max-w-sm space-y-6 p-8 text-center"><div className="mx-auto w-fit animate-pulse rounded-full ring-8 ring-purple/40">{face}</div><div><h2 className="break-words text-3xl font-extrabold">{other.name}</h2><p className="text-lg text-slate-300">{call.camera ? "wants to video call" : "is calling"}</p></div><p role="status" className="text-red-300 empty:hidden">{note === "Ringing…" ? "" : note}</p>
    <div className="flex flex-col gap-3">{call.camera && <button autoFocus disabled={busy} className="flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 font-semibold disabled:opacity-50" onClick={() => answer(true)}><Video size={20} />Answer with video</button>}<button disabled={busy} className={`flex items-center justify-center gap-2 rounded-full px-6 py-3.5 font-semibold disabled:opacity-50 ${call.camera ? "bg-white/15" : "bg-emerald-600"}`} onClick={() => answer(false)}><Phone size={20} />{call.camera ? "Answer without video" : "Answer"}</button><button className="flex items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-3.5 font-semibold" onClick={end}><PhoneOff size={20} />Not now</button></div>{!relay && <p className="text-sm text-slate-400">Calls go straight between the two of you, so someone technical could see your internet address.</p>}</div></div>;
  const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  return <section role="dialog" data-call aria-label={`Call with ${other.name}`} className={`fixed z-[310] overflow-hidden bg-[#0b0911] text-white shadow-2xl ${small ? "bottom-24 right-4 h-56 w-72 max-w-[calc(100vw-2rem)] rounded-[24px] border border-white/15 md:bottom-6" : "inset-0"}`}>
    <video ref={far} autoPlay playsInline className={`absolute inset-0 h-full w-full ${small ? "object-cover" : "object-contain"} ${theirs.cam && on ? "" : "opacity-0"}`} />
    {(!theirs.cam || !on || !!note) && <div className={`absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center ${theirs.cam && on ? "bg-black/60" : ""}`}>{face}{!small && <h2 className="break-words text-3xl font-extrabold">{other.name}</h2>}<p role="status" className="text-lg text-slate-300">{note || (on && !theirs.cam && !small ? "Camera off" : "")}</p>{on && !!note && secs > 25 && !small && <p className="max-w-md text-slate-300">If it won’t connect, one of your networks is blocking it. Try different Wi-Fi or a phone hotspot.</p>}</div>}
    {!small && <p className="absolute left-1/2 top-[max(1.25rem,env(safe-area-inset-top))] flex max-w-[60vw] -translate-x-1/2 items-center gap-2 rounded-full bg-black/60 px-4 py-2 font-semibold"><span className="truncate">{other.name}</span>{on && <time>{time}</time>}{on && !theirs.mic && <MicOff size={16} aria-label={`${other.name} is muted`} className="shrink-0" />}</p>}
    <video ref={near} autoPlay muted playsInline className={`absolute rounded-2xl border border-white/20 bg-black object-cover ${mirror ? "-scale-x-100" : ""} ${cam ? "" : "hidden"} ${small ? "right-2 top-2 h-16 w-12" : "right-4 top-[max(1.25rem,env(safe-area-inset-top))] h-40 w-28 sm:h-36 sm:w-60"}`} />
    <button aria-label={small ? "Make the call bigger" : "Make the call smaller"} className="absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-full bg-black/60" onClick={() => setSmall(!small)}>{small ? <Maximize2 size={18} /> : <Minimize2 size={20} />}</button>
    <div className={`absolute inset-x-0 flex justify-center gap-3 ${small ? "bottom-2" : "bottom-[max(1.75rem,env(safe-area-inset-bottom))]"}`}>
      {on && <><button aria-label={mic ? "Mute" : "Unmute"} aria-pressed={!mic} className={`${round} ${small ? "!h-11 !w-11" : ""} ${mic ? "bg-white/20" : "bg-white text-black"} backdrop-blur`} onClick={() => { setMic(!mic); line.current?.mic(!mic); }}>{mic ? <Mic /> : <MicOff />}</button><button aria-label={cam ? "Turn camera off" : "Turn camera on"} aria-pressed={!cam} disabled={busy} className={`${round} ${small ? "!h-11 !w-11" : ""} ${cam ? "bg-white/20" : "bg-white text-black"} backdrop-blur`} onClick={() => lens(!cam)}>{cam ? <Video /> : <VideoOff />}</button>{cam && !small && /Mobi|Android|iPhone/i.test(navigator.userAgent) && <button aria-label="Switch camera" disabled={busy} className={`${round} bg-white/20 backdrop-blur`} onClick={async () => { setBusy(true); try { setMirror((await line.current!.flip()) === "user"); } catch { setNote(""); } setBusy(false); }}><SwitchCamera /></button>}</>}
      <button aria-label={on ? "End call" : "Cancel call"} className={`${round} ${small ? "!h-11 !w-11" : "!w-20"} bg-red-600`} onClick={end}><PhoneOff /></button></div></section>;
}
