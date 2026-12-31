"use client";
import { android, iphone } from "@/lib/phone";
import { useEffect, useRef, useState } from "react";
import { Eye, Mic, MicOff, Monitor, Video, VideoOff } from "lucide-react";
import Side from "./Side";
import { hosting, rpc, secure, type Safety, type Said, type Tick } from "@/lib/live";
const WHO = [["everyone", "Everyone on Musi"], ["followers", "My followers"], ["following", "People I follow"]] as const;

export default function Host({ onClose }: { onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null), room = useRef<ReturnType<typeof hosting> | null>(null), after = useRef(""), camera = useRef<MediaStreamTrack | null>(null), liveRef = useRef("");
  const [live, setLive] = useState(""), [title, setTitle] = useState(""), [adult, setAdult] = useState(false), [music, setMusic] = useState(true), [note, setNote] = useState("Turning on your camera…"), [tick, setTick] = useState<Tick | null>(null), [chat, setChat] = useState<Said[]>([]), [mic, setMic] = useState(true), [cam, setCam] = useState(true), [screen, setScreen] = useState(false), [busy, setBusy] = useState(false), [done, setDone] = useState(false), [who, setWho] = useState<string>("everyone"), [safe, setSafe] = useState<Safety | null>(null), held = useRef(false);
  useEffect(() => { rpc<Safety>("live_safety", {}).then(setSafe).catch(() => {}); }, []);
  const rule = async (j: Record<string, unknown>) => { try { await rpc("live_set", { l: live, j }); setTick((t) => t && { ...t, ...j }); setNote("Saved."); } catch (e) { setNote((e as Error).message); } };
  const off = () => { room.current?.close(); room.current = null; stream.current?.getTracks().forEach((t) => t.stop()); camera.current?.stop(); stream.current = null; };
  useEffect(() => {
    let gone = false; if (live) return;
    // Music mode turns off the voice clean-up that makes instruments sound thin.
    const audio = music ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 } : true;
    navigator.mediaDevices.getUserMedia({ audio, video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } } }).catch(() => navigator.mediaDevices.getUserMedia({ audio })).then((s) => { if (gone) return s.getTracks().forEach((t) => t.stop()); stream.current?.getTracks().forEach((t) => t.stop()); stream.current = s; if (video.current) video.current.srcObject = s; setNote(s.getVideoTracks().length ? "" : "No camera found, so this will be sound only."); }).catch(() => !gone && setNote("Allow your camera and microphone to go live."));
    return () => { gone = true; };
  }, [music]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (liveRef.current) rpc("end_live", { l: liveRef.current }).catch(() => {}); off(); }, []);
  useEffect(() => {
    if (!live || done) return; let stop = false, misses = 0, t = 0, wait = 1500;
    const step = async () => {
      try {
        const x = await rpc<Tick>("live_tick", { l: live, after: after.current }); if (stop) return; misses = 0; setNote((n) => (n.startsWith("Connection") ? "" : n));
        if (x.ended) { liveRef.current = ""; off(); setDone(true); return setNote("Your live has ended."); }
        setTick(x); if (x.messages.length) { after.current = x.messages[x.messages.length - 1].at; setChat((c) => [...c, ...x.messages.filter((m) => !c.some((y) => y.id === m.id))].slice(-200)); } if (x.gone.length) setChat((c) => c.filter((m) => !x.gone.includes(m.id)));
        if (x.held !== held.current) { held.current = x.held; room.current?.hold(x.held); setMic(!x.held); setCam(!x.held); setNote(x.held ? "" : "The Musi team has looked and you’re good to carry on."); } await room.current?.handle(x.signals); room.current?.keep(x.kids); wait = x.count > 20 ? 2500 : 1500;
      } catch { if (++misses > 2 && !stop) setNote("Connection problem. Trying again…"); }
      if (!stop) t = window.setTimeout(step, wait);
    };
    step(); return () => { stop = true; clearTimeout(t); };
  }, [live, done]);
  const start = async () => { if (!stream.current) return; setBusy(true); try { after.current = new Date(Date.now() - 60000).toISOString(); const id = await rpc<string>("go_live", { name: title.trim(), audience_: who }); liveRef.current = id; await secure().catch((e) => { rpc("end_live", { l: id }).catch(() => {}); liveRef.current = ""; throw e; }); room.current = hosting(id, stream.current); setLive(id); setNote(""); } catch (e) { setNote((e as Error).message); } setBusy(false); };
  const end = async () => { if (!confirm("End your live?")) return; try { await rpc("end_live", { l: live }); liveRef.current = ""; off(); setDone(true); setNote("Your live has ended."); } catch (e) { setNote(`${(e as Error).message}. Try again.`); } };
  const toggle = (kind: "audio" | "video") => { if (held.current) return; const t = stream.current?.getTracks().find((x) => x.kind === kind); if (t) { t.enabled = !t.enabled; (kind === "audio" ? setMic : setCam)(t.enabled); } };
  const back = async () => { const s = stream.current, now = s?.getVideoTracks()[0]; if (!s || !camera.current) return; if (now) { now.stop(); s.removeTrack(now); } s.addTrack(camera.current); await room.current?.swap(camera.current); camera.current = null; setScreen(false); };
  const present = async () => {
    if (screen) return back(); const s = stream.current, old = s?.getVideoTracks()[0]; if (!s || !old) return setNote("Screen sharing needs a camera connected first.");
    try { const t = (await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })).getVideoTracks()[0]; camera.current = old; s.removeTrack(old); s.addTrack(t); await room.current?.swap(t); t.onended = () => back(); setScreen(true); setNote(""); } catch { setNote("Screen sharing didn’t start."); }
  };
  const remove = async (who: string, name: string) => { if (!confirm(`Remove ${name} from this live? They can’t come back in.`)) return; try { await rpc("live_remove", { l: live, who }); room.current?.drop(who); setChat((c) => c.filter((m) => m.author !== who)); } catch (e) { setNote((e as Error).message); } };
  return (
    <main className="mx-auto grid max-w-6xl gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-4"><div className="relative aspect-video overflow-hidden rounded-3xl bg-black"><video ref={video} autoPlay muted playsInline className={`h-full w-full object-contain ${screen ? "" : "-scale-x-100"}`} />{live && !done && <div className="absolute left-4 top-4 flex gap-2"><b className="rounded-full bg-red-600 px-3 py-1">LIVE</b><span className="flex items-center gap-1 rounded-full bg-black/60 px-3 py-1"><Eye size={15} />{tick?.count ?? 0}</span></div>}{tick?.held && !done && <p role="alert" className="absolute inset-0 grid place-items-center bg-black/85 p-8 text-center text-lg">A few people reported this live, so it’s on hold while the Musi team checks it. Nobody can see or hear you right now.</p>}</div>
        <p role="status" className="text-purple empty:hidden">{note}</p>
        {done ? <button className="rounded-full bg-purple px-6 py-3 font-semibold" onClick={onClose}>Done</button> : live ? <><h1 className="break-words text-2xl font-bold">{title}</h1><div className="flex flex-wrap gap-2"><button aria-pressed={!mic} className={`chip ${mic ? "" : "!bg-red-600"}`} onClick={() => toggle("audio")}>{mic ? <Mic size={16} /> : <MicOff size={16} />}{mic ? "Mute" : "Unmute"}</button><button aria-pressed={!cam} className={`chip ${cam ? "" : "!bg-red-600"}`} onClick={() => toggle("video")}>{cam ? <Video size={16} /> : <VideoOff size={16} />}{cam ? "Camera off" : "Camera on"}</button>{!!navigator.mediaDevices?.getDisplayMedia && !android() && !iphone() && <button aria-pressed={screen} className={`chip ${screen ? "!bg-purple" : ""}`} onClick={present}><Monitor size={16} />{screen ? "Back to camera" : "Share screen"}</button>}<button className="chip ml-auto !bg-red-600 !px-6" onClick={end}>End live</button></div>
          <div className="glass flex flex-wrap items-center gap-3 p-4"><label className="font-semibold">Who can watch<select className="ml-2 rounded-xl bg-line px-3 py-2 font-normal" value={tick?.audience ?? who} onChange={(e) => (e.target.value === "everyone" || confirm("Anyone who isn’t on that list will be let go now. Carry on?")) && rule({ audience: e.target.value })}>{WHO.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label><button aria-pressed={tick?.chat === false} className={`chip !px-4 ${tick?.chat === false ? "!bg-red-600" : ""}`} onClick={() => rule({ chat: tick?.chat === false })}>{tick?.chat === false ? "Turn chat on" : "Turn chat off"}</button><label>Slow chat<select className="ml-2 rounded-xl bg-line px-3 py-2" value={tick?.slow ?? 0} onChange={(e) => rule({ slow: Number(e.target.value) })}><option value={0}>Off</option><option value={10}>10 seconds</option><option value={30}>30 seconds</option></select></label></div>
          {!!tick?.viewers.length && <div className="glass p-4"><h2 className="mb-2 font-semibold">Watching ({tick.count})</h2><div className="flex max-h-60 flex-wrap gap-2 overflow-y-auto">{tick.viewers.map((v) => <span key={v.id} className="chip">{v.name}<button className="text-red-300 underline" onClick={() => remove(v.id, v.name)}>Remove</button></span>)}</div></div>}</>
          : <form className="glass space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); start(); }}><label className="block">What are you doing?<input required minLength={2} maxLength={80} placeholder="Writing a song from scratch" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-xl bg-line px-4" /></label>
            <label className="block">Who can watch?<select value={who} onChange={(e) => setWho(e.target.value)} className="mt-1 w-full rounded-xl bg-line px-4 py-2.5">{WHO.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={music} onChange={(e) => setMusic(e.target.checked)} />Music mode, for better sound when you play. Wear headphones.</label><label className="flex items-center gap-2"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />I’m 18 or over, and I’ll follow the Musi rules.</label>
            <p className="text-slate-400">Up to 100 people can watch and chat at once. {safe?.relay ? "Your internet address is hidden." : "Your video goes straight to the first few, and they pass it on to the rest, so someone technical could see your internet address."} Check nothing behind you shows your address, school or anything private.</p>
            <div className="flex gap-2"><button disabled={!adult || busy || !!note.startsWith("Allow") || title.trim().length < 2} className="rounded-full bg-red-600 px-7 py-3 font-semibold disabled:opacity-40">{busy ? "Starting…" : "Go live"}</button><button type="button" className="chip !px-5" onClick={onClose}>Cancel</button></div></form>}</section>
      {live && <Side live={live} list={chat} hearts={tick?.hearts ?? 0} host onRemove={remove} onGone={(id) => setChat((c) => c.filter((m) => m.id !== id))} />}
    </main>
  );
}
