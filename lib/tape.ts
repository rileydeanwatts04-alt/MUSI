import { RATE, listen, record, sound } from "./sing";
export type Clip = Float32Array<ArrayBuffer>;
// Records from the microphone, for the short things in Play. It stops by itself at the limit.
export async function tape(phones: boolean, begin: (c: AudioContext) => number) {
  const c = sound(), mic = await listen(phones), t0 = begin(c), r = await record(mic, () => { const t = c.currentTime - t0; return t > 0 ? t : null; });
  return { secs: () => Math.max(0, c.currentTime - t0), level: r.level, note: r.note, async end(): Promise<Clip> { const { x } = await r.end(); mic.getTracks().forEach((t) => t.stop()); return x; } };
}
// Plays recordings one after another, or together.
export function play(list: { x: Clip; at: number }[], done?: () => void, into?: AudioNode) {
  const c = sound(), t0 = c.currentTime + 0.08, long = list.reduce((m, p) => Math.max(m, p.at + p.x.length / RATE), 0), look = c.createAnalyser(); look.fftSize = 512; look.connect(into ?? c.destination);
  const src = list.map((p) => { const b = c.createBuffer(1, Math.max(1, p.x.length), RATE), s = c.createBufferSource(); b.copyToChannel(p.x, 0); s.buffer = b; s.connect(look); s.start(t0 + p.at); return s; }), t = setTimeout(() => { done?.(); }, long * 1000 + 150), buf = new Float32Array(512);
  return { long, at: () => c.currentTime - t0, level: () => { look.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; return Math.sqrt(e / buf.length); }, stop() { clearTimeout(t); src.forEach((s) => { try { s.stop(); } catch {} }); look.disconnect(); } };
}
export const clicks = (c: AudioContext, from: number, bpm: number, n: number) => { for (let k = 0; k < n; k++) { const o = c.createOscillator(), g = c.createGain(), t = from + (k * 60) / bpm; o.frequency.value = k % 4 ? 900 : 1350; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.06); } };
// Each part of a song chain is as close to 10 seconds as a whole number of bars gets.
export const part = (bpm: number) => (Math.max(2, Math.round(10 / (240 / bpm))) * 240) / bpm;
