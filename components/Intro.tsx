"use client";
import { isStill } from "@/lib/access";
import Trailer from "@/components/Trailer";
import { useEffect, useRef, useState } from "react";

const NOTES = ["♪", "♫", "♩", "♬"], LENGTH = 4300;
// A short original chime, made on the spot so there is no sound file to load. Louder and fuller on phones, whose speakers can't play the deep note.
function chime(c: AudioContext) {
  const small = matchMedia("(pointer: coarse)").matches, out = c.createGain(), flat = c.createDynamicsCompressor(); out.gain.value = small ? 0.6 : 0.22; out.connect(flat).connect(c.destination);
  const ring = (f: number, at: number, len: number, v: number, type: OscillatorType) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); };
  [220, 261.6, 329.6, 440, 523.3].forEach((f, i) => ring(f, 0.1 + i * 0.13, 0.7, 0.4, "triangle"));
  ring(65.4, 1.05, 1, 1, "sine"); if (small) { ring(130.8, 1.05, 1.1, 0.5, "triangle"); ring(196, 1.05, 1.1, 0.25, "triangle"); }
  [261.6, 329.6, 392, 523.3, 659.3].forEach((f) => { ring(f, 1.05, 2.4, 0.22, "triangle"); ring(f * 1.004, 1.05, 2.4, 0.08, "sawtooth"); });
}
// Plays once each time Musi is opened.
export default function Intro() {
  // "" gets the sound ready, "tap" waits for a touch, "go" plays. Phones won't allow any sound until the screen's been touched.
  const [film, setFilm] = useState(false), [on, setOn] = useState(true), [leaving, setLeaving] = useState(false), [step, setStep] = useState<"" | "tap" | "go">(""), sound = useRef<AudioContext | null>(null), begun = useRef(false);
  const quiet = () => { sound.current?.close().catch(() => {}); sound.current = null; }, done = () => { begun.current = true; try { sessionStorage.setItem("musi-intro", "1"); } catch {} setOn(false); quiet(); };
  const begin = () => { if (begun.current) return; begun.current = true; try { if (sound.current?.state === "running") chime(sound.current); } catch { /* no sound here */ } setStep("go"); };
  const touch = () => { if (begun.current || step !== "tap") return; const c = sound.current; if (!c) return begin(); Promise.race([c.resume(), new Promise((r) => setTimeout(r, 400))]).catch(() => {}).then(begin); };
  useEffect(() => {
    try { if (sessionStorage.getItem("musi-intro")) return setOn(false); } catch {}
    // The very first time Musi opens on this device, the trailer plays. After that it’s the short intro.
    try { if (!localStorage.getItem("musi-trailer") && !isStill() && !/^\/(update|scan)/.test(location.pathname.replace(/^\/MUSI\/app/, ""))) { localStorage.setItem("musi-trailer", "1"); setFilm(true); return; } } catch {}
    begun.current = false; try { sound.current = new AudioContext(); } catch { /* no sound here */ } const c = sound.current; let wait: ReturnType<typeof setTimeout>;
    // Starts by itself as soon as sound is allowed. If it still isn't, phones ask for a tap and computers carry on.
    const look = () => { if (c?.state === "running") begin(); }; c?.addEventListener("statechange", look); look();
    const first = setTimeout(() => { if (begun.current) return; if (!c || location.protocol === "musi:") return begin(); setStep("tap"); wait = setTimeout(begin, 6000); }, 500);
    return () => { clearTimeout(first); clearTimeout(wait); c?.removeEventListener("statechange", look); quiet(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (step !== "go") return; const still = isStill(), a = setTimeout(() => setLeaving(true), still ? 1000 : LENGTH - 700), b = setTimeout(done, still ? 1700 : LENGTH); return () => { clearTimeout(a); clearTimeout(b); }; }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!on) return null;
  if (film) return <Trailer first onDone={done} />;
  if (step !== "go") return <div role="dialog" aria-label="Musi intro" data-sfx="" className="intro cursor-pointer" onClick={touch}><div className={`absolute inset-0 flex flex-col items-center justify-center gap-10 ${step ? "" : "invisible"}`}><img src="/wordmark.png" alt="Musi" className="w-52" /><button autoFocus className="animate-pulse rounded-lg bg-purple px-10 py-4 text-lg font-bold">Tap to start</button></div></div>;
  return (
    <div role="dialog" aria-label="Musi intro" data-sfx="" className={`intro ${leaving ? "leaving" : ""}`}>
      <div className="intro-glow" />
      <div className="intro-bars" aria-hidden>{Array.from({ length: 41 }, (_, i) => { const d = Math.abs(i - 20); return <i key={i} style={{ height: `${(18 + 60 * Math.exp(-d * d / 90) * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7)))).toFixed(1)}%`, animationDelay: `${(d * 0.022).toFixed(3)}s,${(0.9 + ((i * 7) % 11) * 0.05).toFixed(2)}s`, animationDuration: `.6s,${(0.38 + ((i * 5) % 7) * 0.05).toFixed(2)}s` }} />; })}</div>
      {[0, 1, 2].map((i) => <div key={i} className="intro-ring" style={{ animationDelay: `${1.05 + i * 0.16}s` }} />)}
      {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 + 0.2, r = 30 + ((i * 7) % 5) * 5; return <span key={i} aria-hidden className="intro-note" style={{ "--x": `${(Math.cos(a) * r).toFixed(1)}vmax`, "--y": `${(Math.sin(a) * r * 0.7).toFixed(1)}vmax`, "--r": `${(i % 2 ? 1 : -1) * (20 + i * 4)}deg`, animationDelay: `${1.05 + (i % 4) * 0.05}s`, fontSize: `${26 + (i % 4) * 12}px` } as React.CSSProperties}>{NOTES[i % 4]}</span>; })}
      <div className="intro-middle"><img src="/mascot/cheer.svg" alt="" className="intro-musi" /><img src="/wordmark.png" alt="Musi" className="intro-word" /><p>Made for musicians</p></div>
      <button className="chip absolute bottom-6 right-6 !bg-black/50" onClick={done}>Skip</button>
    </div>
  );
}
