"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PanelRight, Pause, Play, Plus, Redo2, Timer, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import EmptyProjectState from "@/components/studio/EmptyProjectState";
import AutoTune from "@/components/studio/AutoTune";
import Timeline from "@/components/Timeline";
import { addRecording, pause, play, restore, applyTune } from "@/lib/engine";
import { audible, useStudio, type Kind } from "@/lib/store";

const btn = "rounded-lg bg-line px-3 py-2 hover:brightness-125";

export default function Studio({ params }: { params: { id: string } }) {
  const s = useStudio();
  const [panel, setPanel] = useState(false);
  const [adding, setAdding] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const record = async () => {
    if (rec.current?.state === "recording") { rec.current.stop(); pause(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
  useEffect(() => {
    const st = useStudio.getState();
    if (st.id !== params.id) { const p = st.projects.find((x) => x.id === params.id); if (p) st.open(p); else return router.replace("/home"); }
    restore(useStudio.getState().tracks.map((t) => t.id)).then(() => useStudio.getState().tracks.forEach((t) => t.tune && applyTune(t.id, t.tune))).catch(() => setError("Saved audio couldn’t be loaded."));
  }, [params.id, router]);
  useEffect(() => { setPanel(window.innerWidth >= 1100); return () => { if (rec.current?.state === "recording") rec.current.stop(); pause(); }; }, []);
  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-panel px-3 py-2">
          <input aria-label="Project name" value={s.name} onChange={(e) => s.set({ name: e.target.value })} className="w-40 rounded bg-transparent px-2 font-semibold" />
          <button className={btn} onClick={() => { pause(); router.push(`/studio/${s.newProject()}`); }}>New</button>
          <button className={btn} aria-label="Undo" onClick={s.undo} disabled={!s.past.length}><Undo2 size={16} /></button>
          <button className={btn} aria-label="Redo" onClick={s.redo} disabled={!s.future.length}><Redo2 size={16} /></button>
          <div className="mx-auto flex items-center gap-2">
            <button aria-label={s.playing ? "Pause" : "Play"} onClick={() => (s.playing ? pause() : play())} className="rounded-full bg-purple p-3 text-white">{s.playing ? <Pause size={18} /> : <Play size={18} />}</button>
            <button aria-label="Record" aria-pressed={recording} onClick={record} className={`rounded-full p-3 ${recording ? "bg-red-600" : "bg-line"}`}><span className={`block h-4 w-4 rounded-full ${recording ? "bg-white" : "bg-red-500"}`} /></button>
            <span className="w-16 font-mono text-teal">{Math.floor(s.position / 4) + 1}.{Math.floor(s.position % 4) + 1}</span>
          </div>
          <button className={`${btn} ${s.metronome ? "text-teal" : ""}`} aria-pressed={s.metronome} aria-label="Metronome" onClick={() => s.set({ metronome: !s.metronome })}><Timer size={16} /></button>
          <label>BPM <input type="number" min={60} max={200} key={s.bpm} defaultValue={s.bpm} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} onBlur={(e) => { const bpm = Math.min(200, Math.max(60, +e.target.value || s.bpm)); e.target.value = String(bpm); s.set({ bpm }); }} className="w-16 rounded bg-line p-1" /></label>
          <label className="flex items-center gap-2">Master<input type="range" min={0} max={1} step={0.01} value={s.master} onChange={(e) => s.set({ master: +e.target.value })} className="w-24" /></label>
          <button className={btn} aria-label="Toggle side panel" onClick={() => setPanel(!panel)}><PanelRight size={16} /></button>
        </div>
        <div className="flex min-h-0 flex-1">
          <main className="flex min-w-0 flex-1 flex-col">
            <div className="relative border-b border-line p-2">
              <button className="flex items-center gap-1 rounded-lg bg-teal px-3 py-1.5 font-semibold text-black" onClick={() => setAdding(!adding)}><Plus size={16} />Add track</button>
              {adding && <div className="absolute z-30 mt-1 flex w-40 flex-col rounded-lg border border-line bg-panel p-1">
                {(["Audio", "MIDI", "Instrument", "Loop"] as Kind[]).map((k) => <button key={k} className="rounded p-2 text-left hover:bg-line" onClick={() => { s.addTrack(k); setAdding(false); }}>{k}</button>)}
              </div>}
            </div>
            {error && <p role="alert" className="px-3 py-1 text-red-400">{error}</p>}
            {s.tracks.length ? <Timeline /> : <EmptyProjectState onRecord={record} onAdd={s.addTrack} onImport={importFile} />}
          </main>
          <AnimatePresence initial={false}>
            {panel && (
              <motion.aside initial={{ width: 0 }} animate={{ width: 280 }} exit={{ width: 0 }} className="shrink-0 overflow-hidden border-l border-line bg-panel">
                <div className="h-full w-[280px] space-y-5 overflow-y-auto p-3">
                  {[["Instruments", ["Analog Bass", "Glass Keys", "Neon Lead", "808 Kit"]], ].map(([title, items]) => (
                    <section key={title as string}><h2 className="mb-2 font-semibold">{title}</h2>
                      {(items as string[]).map((i) => <div key={i} className="mb-1 rounded-lg bg-line px-3 py-2">{i}</div>)}
                      <p className="text-xs text-slate-500">Preview only for now.</p></section>
                  ))}
                  <AutoTune />
                  <section><h2 className="mb-2 font-semibold">Effects</h2>
                    <label className="block">Reverb<input type="range" min={0} max={0.8} step={0.01} value={s.reverb} onChange={(e) => s.set({ reverb: +e.target.value })} className="w-full" /></label>
                    <label className="block">Tone<input type="range" min={500} max={16000} step={100} value={s.tone} onChange={(e) => s.set({ tone: +e.target.value })} className="w-full" /></label>
                  </section>
                  <section><h2 className="mb-2 font-semibold">Mixer</h2>
                    <div className="flex gap-3 overflow-x-auto">
                      {s.tracks.map((t) => (
                        <div key={t.id} className="flex w-12 shrink-0 flex-col items-center gap-1">
                          <div className="flex h-32 gap-1">
                            <input type="range" min={0} max={1} step={0.01} value={t.volume} aria-label={`${t.name} fader`} onChange={(e) => s.patch(t.id, { volume: +e.target.value })} style={{ writingMode: "vertical-lr", direction: "rtl", accentColor: t.color }} />
                            <div className="flex w-2 items-end rounded bg-bg"><div className="w-full rounded bg-teal" style={{ height: s.playing && audible(t, s.tracks) && t.regions.some((r) => s.position >= r.start && s.position < r.start + r.length) ? `${t.volume * (60 + 40 * Math.abs(Math.sin(s.position * 6)))}%` : "0%" }} /></div>
                          </div>
                          <span className="w-full truncate text-center text-[10px]">{t.name}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
        <footer className="flex items-center gap-4 border-t border-line bg-panel px-3 py-1 text-xs">
          <label className="flex items-center gap-2">Zoom<input type="range" min={12} max={60} value={s.zoom} onChange={(e) => s.set({ zoom: +e.target.value })} /></label>
          <label>Snap / grid <select value={s.snap} onChange={(e) => s.set({ snap: +e.target.value })} className="rounded bg-line"><option value={4}>1 bar</option><option value={1}>1 beat</option><option value={0.25}>1/16</option></select></label>
        </footer>
      </div>
    </div>
  );
}
