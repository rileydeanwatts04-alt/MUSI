"use client";
import { useEffect, useRef, useState } from "react";
import { Cloud, FastForward, Magnet, Maximize, Mic, Music, Pause, Play, Plus, Redo2, Repeat, Rewind, Star, Undo2, Volume2 } from "lucide-react";
import Mixer from "@/components/studio/Mixer";
import { useRouter } from "next/navigation";
import EmptyProjectState from "@/components/studio/EmptyProjectState";
import Timeline from "@/components/Timeline";
import { addRecording, pause, play, restore, applyTune } from "@/lib/engine";
import { BEATS, useStudio } from "@/lib/store";

export default function Studio({ params }: { params: { id: string } }) {
  const s = useStudio();
  const [adding, setAdding] = useState(false);
  const [star, setStar] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const record = async () => {
    if (rec.current?.state === "recording") { rec.current.stop(); pause(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: (() => { const { mic, clean } = useStudio.getState().prefs; return { deviceId: mic || undefined, echoCancellation: clean, noiseSuppression: clean, autoGainControl: clean }; })() });
      const parts: Blob[] = [], start = useStudio.getState().position, r = new MediaRecorder(stream);
      r.ondataavailable = (e) => parts.push(e.data);
      const id = useStudio.getState().addTrack("Audio", "Recording", true);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop()); setRecording(false);
        await load(id, new Blob(parts), start);
      };
      rec.current = r; r.start(); setRecording(true); setError(""); play();
    } catch { setError("Allow microphone access to record."); }
  };
  const load = async (id: string, blob: Blob, start: number) => {
    try {
      const seconds = await addRecording(id, blob);
      const { bpm, patch } = useStudio.getState();
      patch(id, { regions: [{ id, start, length: Math.max(1, Math.ceil((seconds * bpm) / 60)) }] });
    } catch { setError("That audio couldn’t be read or saved."); }
  };
  const importFile = (f: File) => load(useStudio.getState().addTrack("Audio", f.name, true), f, 0);
  const router = useRouter();
  useEffect(() => { s.tracks.forEach((t) => applyTune(t.id, t.tune)); }, [s.tracks]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.target !== document.body) return;
      e.preventDefault(); const st = useStudio.getState();
      if (rec.current?.state === "recording") { rec.current.stop(); pause(); } else if (st.playing) pause(); else play();
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    const st = useStudio.getState();
    if (st.id !== params.id) { const p = st.projects.find((x) => x.id === params.id); if (p) st.open(p); else return router.replace("/home"); }
    restore(useStudio.getState().tracks.flatMap((t) => [t.id, ...t.regions.map((r) => r.buf ?? t.id)])).then(() => useStudio.getState().tracks.forEach((t) => t.tune && applyTune(t.id, t.tune))).catch(() => setError("Saved audio couldn’t be loaded."));
  }, [params.id, router]);
  useEffect(() => { return () => { if (rec.current?.state === "recording") rec.current.stop(); pause(); }; }, []);
  const seek = (position: number) => { const was = useStudio.getState().playing; if (recording) return; pause(); s.set({ position: Math.max(0, Math.min(BEATS - 1, position)) }); if (was) play(); };
  const sec = (s.position * 60) / s.bpm, time = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${(sec % 60).toFixed(3).padStart(6, "0")}`;
  const icon = "rounded-lg p-2 hover:bg-white/10 disabled:opacity-30";
  return (
    <div className="flex h-full min-h-[560px] flex-col gap-3 p-3">
      <div className="flex min-h-0 flex-1 gap-3">
        <section className="glass flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line p-2">
            <Music className="ml-2 text-purple" />
            <input aria-label="Project name" value={s.name} onChange={(e) => s.set({ name: e.target.value })} className="w-44 bg-transparent text-base font-semibold" />
            <button aria-label="Favourite" aria-pressed={star} className={icon} onClick={() => setStar(!star)}><Star size={18} className={`text-purple ${star ? "fill-purple" : ""}`} /></button>
            <button aria-label="Undo" className={icon} onClick={s.undo} disabled={!s.past.length}><Undo2 size={18} /></button>
            <button aria-label="Redo" className={icon} onClick={s.redo} disabled={!s.future.length}><Redo2 size={18} /></button>
            <span title="Saved automatically in this browser" className="p-2"><Cloud size={18} /></span>
            <div className="relative ml-auto">
              <button aria-label="Add track" className={icon} onClick={() => setAdding(!adding)}><Plus size={18} /></button>
              {adding && <div className="glass absolute right-0 z-30 flex w-44 flex-col p-1">
                {(["Audio", "MIDI", "Instrument", "Loop"] as const).map((k) => <button key={k} className="rounded p-2 text-left hover:bg-white/10" onClick={() => { s.addTrack(k); setAdding(false); }}>{k}</button>)}
                <label className="cursor-pointer rounded p-2 hover:bg-white/10">Import audio<input type="file" accept="audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); setAdding(false); }} /></label>
              </div>}
            </div>
          </div>
          {error && <p role="alert" className="px-3 py-1 text-red-400">{error}</p>}
          {s.tracks.length ? <Timeline onSeek={seek} /> : <div className="m-auto flex flex-col items-center"><EmptyProjectState onRecord={record} onAdd={s.addTrack} onImport={importFile} /><button className="text-purple underline" onClick={s.demo}>Or load the Midnight Drive demo</button></div>}
        </section>
        <Mixer />
      </div>
      <footer className="glass flex flex-wrap items-center gap-4 px-4 py-2">
        <label className="flex items-center gap-1"><Music size={16} /><input type="number" key={s.bpm} defaultValue={s.bpm} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} onBlur={(e) => { const bpm = Math.min(200, Math.max(60, +e.target.value || s.bpm)); e.target.value = String(bpm); s.set({ bpm }); }} className="w-9 bg-transparent" />BPM</label>
        <span className="w-20 font-mono">{time}</span><span className="text-slate-400">Bar {Math.floor(s.position / 4) + 1} / {BEATS / 4}</span>
        <button aria-label="Back one bar" className={icon} onClick={() => seek(s.position - 4)}><Rewind size={20} className="fill-current" /></button>
        <button aria-label={s.playing ? "Pause" : "Play"} onClick={() => (recording ? record() : s.playing ? pause() : play())} className="rounded-full border-2 border-purple p-3 shadow-lg shadow-purple/50">{s.playing ? <Pause size={20} className="fill-white" /> : <Play size={20} className="fill-white" />}</button>
        <button aria-label="Forward one bar" className={icon} onClick={() => seek(s.position + 4)}><FastForward size={20} className="fill-current" /></button>
        <button aria-label="Record" aria-pressed={recording} onClick={record} className={`rounded-full p-2 ${recording ? "bg-red-600" : "bg-white/10 text-red-400"}`}><Mic size={18} /></button>
        <input aria-label="Position" type="range" min={0} max={BEATS - 1} step={0.25} value={s.position} onChange={(e) => seek(+e.target.value)} className="min-w-24 flex-1" />
        <Volume2 size={18} /><input aria-label="Master volume" type="range" min={0} max={1} step={0.01} value={s.master} onChange={(e) => s.set({ master: +e.target.value })} className="w-24" />
        <button aria-pressed={s.loop} className={`chip ${s.loop ? "!bg-purple" : ""}`} onClick={() => s.set({ loop: !s.loop })}><Repeat size={16} />Loop</button>
        <button aria-pressed={s.snap > 0} className={`chip ${s.snap > 0 ? "!bg-purple" : ""}`} title="Snap to grid" onClick={() => s.set({ snap: s.snap ? 0 : 1 })}><Magnet size={16} />Snap</button>
        <button aria-label="Full screen" className={icon} onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}><Maximize size={18} /></button>
      </footer>
    </div>
  );
}
