"use client";
import { useEffect, useState } from "react";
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
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech || !line || !voice) return;
    speech.cancel();
    const say = new SpeechSynthesisUtterance(line.text);
    say.pitch = 1.7; say.rate = 1.05; say.volume = volume;
    speech.speak(say);
    return () => speech.cancel();
  }, [line, voice, volume, again]);
  const done = () => {
    try { if (topic === "welcome") localStorage.setItem(`musi-tour-${user}`, "1"); if (topic) localStorage.setItem(`musi-done-${topic}`, "1"); } catch {}
    useTour.setState({ topic: null });
  };
  const found = Object.entries(GUIDES).filter(([, g]) => `${g.title} ${g.steps.map((s) => s.text).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <button aria-label="Musi help" onClick={() => setHelp(!help)} className="fixed bottom-24 right-4 z-50 h-16 w-16 rounded-full border border-purple bg-[#140f26] p-1 shadow-lg shadow-purple/50">
        <img src="/mascot/wink.png" alt="" className="h-full w-full object-contain" /></button>
      {help && <div role="dialog" aria-label="Musi help" className="glass fixed bottom-44 right-4 z-50 w-72 space-y-2 p-3">
        <p className="font-semibold">Hey! Need a little help finding your way around?</p>
        <input aria-label="Search help" placeholder="Search help" value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-lg bg-line px-3 py-2" />
        {found.map(([k, g]) => <button key={k} onClick={() => open(k)} className="chip w-full">{g.title}</button>)}
        {!found.length && <p className="text-slate-400">No help topic matches that yet.</p>}
      </div>}
      {line && guide && <div role="dialog" aria-label={guide.title} className="fixed inset-x-0 bottom-0 z-[60] flex justify-center p-3">
        <div className="glass flex w-full max-w-2xl items-center gap-4 p-4 shadow-2xl shadow-purple/40">
          <img key={line.face + step} src={`/mascot/${line.face}.png`} alt="Musi mascot" className="mascot h-28 w-28 shrink-0 object-contain sm:h-40 sm:w-40" />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-xs text-purple">{guide.title} · {step + 1} of {guide.steps.length}</p>
            <p aria-live="polite">{line.text}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <button className="chip" disabled={!step} onClick={() => setStep(step - 1)}>Back</button>
              <button className="chip !bg-purple" onClick={() => (step + 1 < guide.steps.length ? setStep(step + 1) : done())}>{step + 1 < guide.steps.length ? "Next" : "Finish"}</button>
              {line.href && <Link href={line.href} className="chip">Show me</Link>}
              <button className="chip" onClick={() => setAgain(again + 1)}>Replay</button>
              <button className="chip" onClick={() => { if (paused) window.speechSynthesis?.resume(); else window.speechSynthesis?.pause(); setPaused(!paused); }}>{paused ? "Resume" : "Pause"}</button>
              <button className="chip" aria-pressed={!voice} onClick={() => { window.speechSynthesis?.cancel(); setVoice(!voice); }}>{voice ? "Mute" : "Unmute"}</button>
              <input aria-label="Voice volume" type="range" min={0} max={1} step={0.1} value={volume} onChange={(e) => setVolume(+e.target.value)} className="w-20" />
              <button className="ml-auto underline" onClick={done}>Skip</button>
            </div>
          </div>
        </div>
      </div>}
    </>
  );
}
