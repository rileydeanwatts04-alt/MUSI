"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GUIDES, open, useTour } from "@/lib/guide";
import { useAuth } from "@/lib/auth";

export default function Mascot() {
  const topic = useTour((s) => s.topic), user = useAuth((s) => s.user);
  const [step, setStep] = useState(0), [help, setHelp] = useState(false), [q, setQ] = useState("");
  const [voice, setVoice] = useState(true), [volume, setVolume] = useState(0.8), [again, setAgain] = useState(0), [paused, setPaused] = useState(false);
  const guide = topic ? GUIDES[topic] : null, line = guide?.steps[step];
  useEffect(() => { try { if (user && !localStorage.getItem(`musi-tour-${user}`)) open("welcome"); } catch {} }, [user]);
  useEffect(() => { setStep(0); setPaused(false); setHelp(false); }, [topic]);
  // Musi's lines are recorded, so the voice is the same friendly one on every computer. Make them again with scripts/voice.py.
  const sound = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (!topic || !line || !voice) return;
    const a = new Audio(`/voice/${topic}-${step}.mp3`); a.volume = volume; sound.current = a; setPaused(false); a.play().catch(() => {});
    return () => { a.pause(); if (sound.current === a) sound.current = null; };
  }, [topic, line, step, voice, again]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sound.current) sound.current.volume = volume; }, [volume]);
  const done = () => {
    try { if (topic === "welcome") localStorage.setItem(`musi-tour-${user}`, "1"); if (topic) localStorage.setItem(`musi-done-${topic}`, "1"); } catch {}
    useTour.setState({ topic: null });
  };
  // Steps aside while you scroll down on a phone, so it never covers what you're reading or about to press.
  const [away, setAway] = useState(false);
  useEffect(() => { const box = document.getElementById("content"); if (!box) return; let last = box.scrollTop; const on = () => { const y = box.scrollTop; if (Math.abs(y - last) < 12) return; setAway(y > last && y > 80); last = y; }; box.addEventListener("scroll", on, { passive: true }); return () => box.removeEventListener("scroll", on); }, []);
  const found = Object.entries(GUIDES).filter(([, g]) => `${g.title} ${g.steps.map((s) => s.text).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <button aria-label="Ask Musi for help" onClick={() => setHelp(!help)} className={`fixed bottom-24 right-4 z-50 h-14 w-14 rounded-full border border-white/10 bg-[#211b2e] p-1 shadow-xl transition-transform duration-300 ${away && !help ? "max-md:translate-x-24" : ""}`}>
        <img src="/mascot/face.svg" alt="" className="h-full w-full object-contain" /></button>
      {help && <div role="dialog" aria-label="Musi help" className="glass fixed bottom-44 right-4 z-50 w-72 space-y-2 p-3">
        <p className="font-semibold">Hey, I’m Musi! Need a hand finding your way around?</p>
        <input aria-label="Search help" placeholder="Search help" value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-lg bg-line px-3 py-2" />
        {found.map(([k, g]) => <button key={k} onClick={() => open(k)} className="chip w-full">{g.title}</button>)}
        {!found.length && <p className="text-slate-400">No help topic matches that yet.</p>}
      </div>}
      {line && guide && <div role="dialog" aria-label={guide.title} className="fixed inset-x-0 bottom-0 z-[60] flex justify-center p-3">
        <div className="glass flex w-full max-w-2xl items-center gap-4 p-4 shadow-2xl shadow-purple/40">
          <img key={line.face + step} src={`/mascot/${line.face}.svg`} alt="Musi, a round little music note with big shiny eyes" className="mascot h-28 w-28 shrink-0 object-contain sm:h-40 sm:w-40" />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-xs text-purple">{guide.title} · {step + 1} of {guide.steps.length}</p>
            <p aria-live="polite">{line.text}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <button className="chip" disabled={!step} onClick={() => setStep(step - 1)}>Back</button>
              <button className="chip !bg-purple" onClick={() => (step + 1 < guide.steps.length ? setStep(step + 1) : done())}>{step + 1 < guide.steps.length ? "Next" : "Finish"}</button>
              {line.href && <Link href={line.href} className="chip">Show me</Link>}
              <button className="chip" onClick={() => setAgain(again + 1)}>Replay</button>
              <button className="chip" onClick={() => { if (paused) sound.current?.play().catch(() => {}); else sound.current?.pause(); setPaused(!paused); }}>{paused ? "Resume" : "Pause"}</button>
              <button className="chip" aria-pressed={!voice} onClick={() => { setVoice(!voice); }}>{voice ? "Mute" : "Unmute"}</button>
              <input aria-label="Voice volume" type="range" min={0} max={1} step={0.1} value={volume} onChange={(e) => setVolume(+e.target.value)} className="w-20" />
              <button className="ml-auto underline" onClick={done}>Skip</button>
            </div>
          </div>
        </div>
      </div>}
    </>
  );
}
