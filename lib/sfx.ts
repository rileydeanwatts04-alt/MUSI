import { inApp, web } from "./phone";
// Little sounds for the phone version. Every one is made on the spot, so there's nothing to download.
export type Kind = "tap" | "go" | "back" | "on" | "off" | "like" | "unlike" | "open" | "close" | "send" | "post" | "yes" | "no" | "ding" | "win" | "bin" | "pick";
export type Pack = "musi" | "bubble" | "piano" | "retro" | "drums";
export const PACKS: [Pack, string][] = [["musi", "Musi"], ["bubble", "Bubbles"], ["piano", "Piano"], ["retro", "Arcade"], ["drums", "Drums"]];
type Set = { on: boolean; vol: number; pack: Pack; buzz: boolean };
const KEY = "musi-sfx", START: Set = { on: true, vol: 0.5, pack: "musi", buzz: true };
let now: Set | null = null, ac: AudioContext | null = null, out: GainNode | null = null, step = 0, last = 0;
export const phone = () => (web() || inApp()) && matchMedia("(pointer: coarse)").matches;
export const get = (): Set => { if (!now) try { now = { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { now = { ...START }; } return now!; };
export const put = (p: Partial<Set>) => { now = { ...get(), ...p }; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* private window */ } };
// Keeps count of open microphones, so calls, voice notes and recordings never pick up a sound.
const mics = new Set<MediaStreamTrack>();
type Session = Navigator & { audioSession?: { type: string } };
export const session = (type: "ambient" | "auto") => { const s = (navigator as Session).audioSession; if (s && s.type !== type && (type === "ambient" || s.type === "ambient")) s.type = type; };
export function watchMics() {
  const d = navigator.mediaDevices as (MediaDevices & { musi?: boolean }) | undefined; if (!d?.getUserMedia || d.musi) return; d.musi = true; const ask = d.getUserMedia.bind(d);
  d.getUserMedia = async (c) => { session("auto"); const s = await ask(c); s.getAudioTracks().forEach((t) => mics.add(t)); return s; };
}
// Quiet whenever there's something to listen to, or a microphone might be on.
export const hush = () => document.hidden || Array.from(mics).some((t) => t.readyState === "live") || document.documentElement.dataset.calm !== undefined || /^\/(studio|live|sing|play|scan)(\/|$)/.test(location.pathname.replace(/^\/MUSI\/app/, "")) || !!document.querySelector("[data-playing],[data-call]") || Array.from(document.querySelectorAll<HTMLMediaElement>("audio,video")).some((m) => !m.paused && !(m.muted && !m.srcObject));
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12), TUNE = [72, 74, 76, 79, 81, 84, 81, 79, 76, 74];
function note(n: number, at: number, len: number, v: number, pack: Pack, slide = 0) {
  const c = ac!, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), f = hz(n); o.type = pack === "retro" ? "square" : pack === "bubble" ? "sine" : "triangle"; if (pack === "retro") v *= 0.7;
  if (pack === "bubble") { o.frequency.setValueAtTime(f * 0.55, t); o.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.07); len = Math.min(len, 0.16); } else { o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(hz(n + slide), t + len); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out!); o.start(t); o.stop(t + len + 0.03);
  if (pack === "piano" || pack === "musi") { const h = c.createOscillator(), k = c.createGain(); h.frequency.value = f * (pack === "piano" ? 2.01 : 3); k.gain.setValueAtTime(v * 0.28, t); k.gain.exponentialRampToValueAtTime(0.0001, t + len * 0.5); h.connect(k).connect(out!); h.start(t); h.stop(t + len); }
}
function hit(what: "kick" | "snare" | "hat" | "clap", at = 0, v = 0.5) {
  const c = ac!, t = c.currentTime + at; if (what === "kick") { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); g.gain.setValueAtTime(v * 1.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(out!); o.start(t); o.stop(t + 0.22); return; }
  const len = what === "hat" ? 0.05 : 0.14, b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = b; f.type = what === "hat" ? "highpass" : "bandpass"; f.frequency.value = what === "hat" ? 7500 : what === "clap" ? 1600 : 2300; g.gain.value = v * (what === "hat" ? 0.5 : 1.1); s.connect(f).connect(g).connect(out!); s.start(t);
}
const swish = (up: boolean, v = 0.16) => { const c = ac!, t = c.currentTime, len = 0.16, b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / d.length); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = 1.4; f.frequency.setValueAtTime(up ? 700 : 2600, t); f.frequency.exponentialRampToValueAtTime(up ? 2800 : 600, t + len); g.gain.value = v; s.connect(f).connect(g).connect(out!); s.start(t); };
const BUZZ: Partial<Record<Kind, number | number[]>> = { tap: 6, go: 8, on: 10, off: 8, like: [12, 40, 18], post: [10, 50, 20], yes: [10, 50, 10], no: [30, 40, 30], win: [15, 40, 15, 40, 40], bin: 18, ding: 14 };
function make(k: Kind, p: Pack) {
  if (p === "drums" && ["tap", "pick", "go", "on", "off", "back"].includes(k)) { const beat = ["kick", "hat", "snare", "hat", "kick", "kick", "clap", "hat"] as const; return hit(beat[step++ % 8]); }
  const n = (x: number, at: number, len: number, v = 0.3, s = 0) => note(x, at, len, v, p === "drums" ? "musi" : p, s);
  // Taps walk up and down one scale, so pressing around plays a tune.
  if (k === "tap" || k === "pick") return n(TUNE[step++ % TUNE.length], 0, 0.14, 0.24); if (k === "go") { swish(true, 0.1); return n(TUNE[step++ % TUNE.length] - 12, 0, 0.2, 0.26); } if (k === "back") { swish(false, 0.1); return n(67, 0, 0.16, 0.22); }
  if (k === "on") { n(76, 0, 0.1); return n(83, 0.06, 0.16); } if (k === "off") { n(79, 0, 0.1, 0.24); return n(72, 0.06, 0.15, 0.22); } if (k === "like") { n(79, 0, 0.12, 0.32); n(84, 0.07, 0.14, 0.32); return n(91, 0.14, 0.32, 0.26); } if (k === "unlike") return n(74, 0, 0.16, 0.2, -5);
  if (k === "open") { swish(true); n(67, 0.02, 0.16, 0.18); return n(74, 0.07, 0.2, 0.18); } if (k === "close") { swish(false); return n(67, 0.02, 0.16, 0.18); } if (k === "send") { swish(true, 0.26); return n(88, 0.07, 0.2, 0.24); } if (k === "bin") { swish(false, 0.22); n(60, 0, 0.14, 0.3, -7); return; }
  if (k === "post") { [72, 76, 79, 84].forEach((x, i) => n(x, i * 0.07, 0.28, 0.3)); return; } if (k === "yes") { n(79, 0, 0.14); return n(86, 0.09, 0.3); } if (k === "no") { n(64, 0, 0.16, 0.3); return n(58, 0.11, 0.26, 0.3); } if (k === "ding") { n(88, 0, 0.5, 0.3); return n(93, 0.1, 0.7, 0.24); }
  [72, 76, 79, 84, 88, 91].forEach((x, i) => n(x, i * 0.075, 0.4, 0.3)); [72, 76, 79, 84].forEach((x) => n(x, 0.5, 0.9, 0.18));
}
export function sfx(k: Kind, test = false) {
  const s = get(); if (!phone() && !test) return; const t = performance.now(), small = k === "tap" || k === "go" || k === "pick" || k === "on" || k === "off"; if (!test && hush()) return session("auto");
  // One press makes one sound, even if it also opens something.
  if (!test && (small && t - last < 45)) return; last = t; if (s.buzz && BUZZ[k] && (s.on || test)) try { navigator.vibrate?.(BUZZ[k]!); } catch { /* not on this phone */ } if (!s.on && !test) return;
  try {
    if (!ac) { ac = new AudioContext(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); }
    // On iPhone this keeps to the silent switch and doesn't stop music from other apps.
    if (!hush()) session("ambient"); out!.gain.value = s.vol; if (ac.state !== "running") ac.resume().then(() => make(k, s.pack)).catch(() => {}); else make(k, s.pack);
  } catch { /* no sound on this phone */ }
}
