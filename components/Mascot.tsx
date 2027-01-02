"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HELP, partFor } from "@/lib/help";
import { GUIDES, open, useTour } from "@/lib/guide";
import { useAuth } from "@/lib/auth";

export default function Mascot() {
  const topic = useTour((s) => s.topic), user = useAuth((s) => s.user);
  const [step, setStep] = useState(0), [help, setHelp] = useState(false), [q, setQ] = useState("");
  const [voice, setVoice] = useState(true), [volume, setVolume] = useState(0.8), [again, setAgain] = useState(0), [paused, setPaused] = useState(false);
  const guide = topic ? GUIDES[topic] : null, line = guide?.steps[step];
  useEffect(() => { const t = setTimeout(() => { try { if (user && !document.querySelector("[data-hello]") && !localStorage.getItem(`musi-tour-${user}`)) !document.querySelector("[data-trailer]") && open("welcome"); } catch {} }, 2500); return () => clearTimeout(t); }, [user]);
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
  // Opened from the top bar on a computer, or the menu on a phone.
  useEffect(() => { const on = () => setHelp((h) => !h); addEventListener("musi-help", on); return () => removeEventListener("musi-help", on); }, []);
  const part = partFor(usePathname()), answers = HELP.flatMap((p) => p.items.map((i) => ({ p, i }))).filter(({ i }) => q.length > 1 && `${i.q} ${i.steps.join(" ")}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5);
  const found = Object.entries(GUIDES).filter(([, g]) => `${g.title} ${g.steps.map((s) => s.text).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      {help && <div role="dialog" aria-label="Musi help" className="fixed inset-x-3 bottom-24 z-[85] space-y-2 rounded-2xl border border-line bg-[#130c20] p-4 shadow-2xl md:inset-x-auto md:bottom-auto md:right-6 md:top-20 md:w-80">
        <div className="flex items-center gap-3"><img src="/mascot/wave.svg" alt="" className="h-12" /><b className="mr-auto text-lg">Need a hand?</b><button aria-label="Close help" className="p-2" onClick={() => setHelp(false)}>Close</button></div><input autoFocus aria-label="Search help" placeholder="Search help" value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-lg bg-line px-3 py-2" />
        {part && !q && <Link href={`/guide?part=${part.id}`} onClick={() => setHelp(false)} className="block rounded-xl bg-purple px-4 py-3 font-semibold">Help with this page</Link>}<Link href="/guide" onClick={() => setHelp(false)} className={`block rounded-xl px-4 py-3 font-semibold ${part && !q ? "bg-white/10" : "bg-purple"}`}>Open the full guide</Link>
        {!!q && answers.map(({ p, i }) => <Link key={i.q} href={`/guide?part=${p.id}`} onClick={() => setHelp(false)} className="chip w-full !whitespace-normal !text-left">{i.q}</Link>)}
        {found.map(([k, g]) => <button key={k} onClick={() => open(k)} className="chip w-full">{g.title}</button>)}
        {!found.length && !answers.length && <p className="text-slate-400">No help topic matches that yet.</p>}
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
