import { db } from "./supabase";
export type Tune = { video: string; song: string; artist: string; channel: string; secs: number };
export type Face = { id: string; name: string; avatar: string };
export type Voice = { id: string; by: Face; voice: string; start: number; secs: number; shift: number; vol: number; fx: Fx; remove?: boolean };
export type Take = { id: string; kind: "solo" | "duet" | "group"; joined: boolean; song: Tune; at: string; words: string; mine: boolean; audience: string; open: boolean; cheers: number; cheered: boolean; joins: number; voices: Voice[] };
export type Fx = "dry" | "studio" | "hall";
export const RATE = 32000;
// The page that shows YouTube's player. It's on the web because YouTube only plays for apps that say who they are.
export const PLAYER = "https://rileydeanwatts04-alt.github.io/MUSI/sing.html";

// Voices are kept small by storing each sample as the step from the last one (IMA ADPCM). It opens the same on every device, to the exact sample.
const ST = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], IX = [-1, -1, -1, -1, 2, 4, 6, 8];
const step = (s: { p: number; i: number }, n: number) => { const q = ST[s.i]; let d = q >> 3; if (n & 4) d += q; if (n & 2) d += q >> 1; if (n & 1) d += q >> 2; s.p = Math.max(-32768, Math.min(32767, s.p + (n & 8 ? -d : d))); s.i = Math.max(0, Math.min(88, s.i + IX[n & 7])); return s.p; };
export function pack(x: Float32Array) {
  const out = new Uint8Array(8 + Math.ceil(x.length / 2)), v = new DataView(out.buffer), s = { p: 0, i: 0 }; out.set([77, 83, 86, 49]); v.setUint32(4, x.length, true);
  for (let k = 0; k < x.length; k++) { const want = Math.max(-1, Math.min(1, x[k])) * 32767, q = ST[s.i]; let d = want - s.p, n = 0; if (d < 0) { n = 8; d = -d; } if (d >= q) { n |= 4; d -= q; } if (d >= q >> 1) { n |= 2; d -= q >> 1; } if (d >= q >> 2) n |= 1; step(s, n); out[8 + (k >> 1)] |= k & 1 ? n << 4 : n; } return out;
}
export function unpack(b: Uint8Array): Float32Array<ArrayBuffer> {
  if (b.length < 9 || b[0] !== 77 || b[1] !== 83 || b[2] !== 86 || b[3] !== 49) throw new Error("This recording is damaged."); const n = Math.min(new DataView(b.buffer, b.byteOffset).getUint32(4, true), (b.length - 8) * 2, RATE * 660), x = new Float32Array(n), s = { p: 0, i: 0 };
  for (let k = 0; k < n; k++) x[k] = step(s, k & 1 ? b[8 + (k >> 1)] >> 4 : b[8 + (k >> 1)] & 15) / 32768; return x;
}
export const getVoice = async (path: string) => { const { data, error } = await db!.storage.from("sing").download(path); if (error || !data) throw new Error("One of the voices didn’t load. Try again."); return unpack(new Uint8Array(await data.arrayBuffer())); };
export async function putVoice(x: Float32Array) { const me = (await db!.auth.getSession()).data.session?.user.id, path = `${me}/${crypto.randomUUID()}.sing`, { error } = await db!.storage.from("sing").upload(path, new Blob([pack(x)], { type: "application/octet-stream" }), { contentType: "application/octet-stream" }); if (error) throw new Error("Your voice didn’t upload. Check your internet and try again."); return path; }
export const dropVoice = (path: string) => db!.storage.from("sing").remove([path]);

// With headphones the microphone is left alone, so singing sounds natural. Without, echo removal keeps the music out of it.
export const listen = (phones: boolean) => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !phones, noiseSuppression: !phones, autoGainControl: false, channelCount: 1 } }).catch(() => { throw new Error("Allow the microphone so you can sing."); });
let ctx: AudioContext | null = null;
export const sound = () => { ctx ??= new AudioContext({ latencyHint: "interactive" }); ctx.resume().catch(() => {}); return ctx; };
const WORK = "registerProcessor('take',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.n=0}process(i){const x=i[0][0];if(x)for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===1024){this.port.postMessage(this.b.slice());this.n=0}}return true}})";
async function tap(c: AudioContext, from: AudioNode, got: (x: Float32Array) => void) {
  const quiet = c.createGain(); quiet.gain.value = 0; quiet.connect(c.destination);
  try { const u = URL.createObjectURL(new Blob([WORK], { type: "text/javascript" })); await c.audioWorklet.addModule(u); URL.revokeObjectURL(u); const w = new AudioWorkletNode(c, "take"); w.port.onmessage = (e) => got(e.data); from.connect(w); w.connect(quiet); return () => { w.port.onmessage = null; from.disconnect(w); w.disconnect(); quiet.disconnect(); }; }
  catch { const p = c.createScriptProcessor(1024, 1, 1); p.onaudioprocess = (e) => got(e.inputBuffer.getChannelData(0).slice()); from.connect(p); p.connect(quiet); return () => { p.onaudioprocess = null; from.disconnect(p); p.disconnect(); quiet.disconnect(); }; }
}
// How high or low someone is singing, as a note number, or 0 when they're quiet.
export function pitch(x: Float32Array, rate: number) {
  let e = 0; for (let k = 0; k < x.length; k++) e += x[k] * x[k]; if (Math.sqrt(e / x.length) < 0.012) return 0; const lo = Math.floor(rate / 1000), hi = Math.min(Math.floor(rate / 70), x.length >> 1), n = x.length - hi, r: number[] = []; let best = 0, top = 0;
  for (let l = lo; l <= hi; l++) { let a = 0, b = 0; for (let k = 0; k < n; k += 2) { a += x[k] * x[k + l]; b += x[k] * x[k] + x[k + l] * x[k + l]; } r[l] = (2 * a) / (b || 1); if (r[l] > top) top = r[l]; } if (top < 0.6) return 0;
  for (let l = lo + 1; l < hi; l++) if (r[l] > top * 0.9 && r[l] >= r[l - 1] && r[l] >= r[l + 1]) { best = l; break; } return best ? 69 + 12 * Math.log2(rate / best / 440) : 0;
}
// Records a voice against the video's own clock, so pauses, adverts and buffering never push it out of time.
export async function record(stream: MediaStream, now: () => number | null) {
  const c = sound(), src = c.createMediaStreamSource(stream), look = c.createAnalyser(); look.fftSize = 2048; src.connect(look); const parts: { at: number; x: Float32Array }[] = []; let start = -1, pos = -1, sum = 0, n = 0, live = true; const sr = c.sampleRate;
  const stop = await tap(c, src, (x) => { if (!live) return; const t = now(); if (t === null) { pos = -1; return; } if (start < 0) start = Math.max(0, t - x.length / sr); const due = Math.round((t - start) * sr) - x.length; if (pos < 0 || Math.abs(due - pos) > sr * 0.25) pos = Math.max(0, due); else { sum += due - pos; n++; } parts.push({ at: pos, x }); pos += x.length; });
  const buf = new Float32Array(2048);
  return { note: () => { look.getFloatTimeDomainData(buf); return pitch(buf, sr); }, level: () => { look.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; return Math.sqrt(e / buf.length); }, secs: () => (pos < 0 ? 0 : pos / sr),
    async end(): Promise<{ x: Float32Array<ArrayBuffer>; start: number }> {
      live = false; stop(); src.disconnect(); const long = parts.reduce((m, p) => Math.max(m, p.at + p.x.length), 0); if (!long) return { x: new Float32Array(0), start: 0 }; const all = new Float32Array(long); parts.forEach((p) => all.set(p.x, p.at));
      const o = new OfflineAudioContext(1, Math.ceil((long / sr) * RATE), RATE), b = o.createBuffer(1, long, sr); b.copyToChannel(all, 0); const s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); const x = (await o.startRendering()).getChannelData(0); let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v)); if (peak > 0.004) { const g = Math.min(8, 0.85 / peak); for (let k = 0; k < x.length; k++) x[k] *= g; }
      return { x, start: Math.max(0, start + (n ? sum / n / sr : 0)) }; } };
}
const rooms = new Map<string, AudioBuffer>();
const space = (c: AudioContext, secs: number) => { const k = `${c.sampleRate}-${secs}`; let b = rooms.get(k); if (!b) { b = c.createBuffer(2, Math.ceil(c.sampleRate * secs), c.sampleRate); for (const ch of [0, 1]) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-5.5 * i) / d.length); } rooms.set(k, b); } return b; };
function chain(c: AudioContext, fx: Fx, vol: number) {
  const inn = c.createGain(), low = c.createBiquadFilter(), comp = c.createDynamicsCompressor(), out = c.createGain(), look = c.createAnalyser(); low.type = "highpass"; low.frequency.value = 85; comp.threshold.value = -24; comp.ratio.value = 3; out.gain.value = vol / 100; look.fftSize = 512; inn.connect(low); low.connect(comp); comp.connect(out); out.connect(look); out.connect(c.destination);
  if (fx !== "dry") { const v = c.createConvolver(), w = c.createGain(); v.buffer = space(c, fx === "hall" ? 2.6 : 1); w.gain.value = fx === "hall" ? 0.55 : 0.28; comp.connect(v); v.connect(w); w.connect(out); } return { inn, out, look, end: () => { out.disconnect(); inn.disconnect(); } };
}
export type Part = { id: string; x: Float32Array<ArrayBuffer>; start: number; shift: number; vol: number; fx: Fx };
// Plays the voices along with the video, and nudges them back if they ever slip.
export function choir(parts: Part[], now: () => number | null) {
  const c = sound(), list = parts.map((p) => { const b = c.createBuffer(1, Math.max(1, p.x.length), RATE); b.copyToChannel(p.x, 0); return { p, b, ch: chain(c, p.fx, p.vol), src: null as AudioBufferSourceNode | null, zero: 0, slip: [] as number[] }; }), buf = new Float32Array(512);
  const off = (v: (typeof list)[number]) => { try { v.src?.stop(); } catch {} v.src?.disconnect(); v.src = null; v.slip = []; };
  const t = setInterval(() => { const at = now(); for (const v of list) { if (at === null) { off(v); continue; } const due = at - v.p.start - v.p.shift / 1000; if (due >= v.b.duration || due < -0.3) { off(v); continue; } if (v.src) { v.slip.push(c.currentTime - v.zero - due); if (v.slip.length > 7) v.slip.shift(); const mid = [...v.slip].sort((a, b) => a - b)[v.slip.length >> 1]; if (v.slip.length > 4 && Math.abs(mid) < 0.07) continue; if (v.slip.length < 5 && Math.abs(v.slip[v.slip.length - 1]) < 0.4) continue; off(v); } v.src = c.createBufferSource(); v.src.buffer = v.b; v.src.connect(v.ch.inn); const wait = Math.max(0, -due); v.src.start(c.currentTime + wait, Math.max(0, due)); v.zero = c.currentTime - due; } }, 120);
  return { set(id: string, j: Partial<Part>) { for (const v of list) if (v.p.id === id) { if (j.vol !== undefined) v.ch.out.gain.value = j.vol / 100; if (j.fx && j.fx !== v.p.fx) { off(v); v.ch.end(); v.ch = chain(c, j.fx, j.vol ?? v.p.vol); } if (j.shift !== undefined && j.shift !== v.p.shift) off(v); v.p = { ...v.p, ...j }; } }, level: (id: string) => { const v = list.find((y) => y.p.id === id); if (!v?.src) return 0; v.ch.look.getFloatTimeDomainData(buf); let e = 0; for (const y of buf) e += y * y; return Math.sqrt(e / buf.length); }, end() { clearInterval(t); list.forEach((v) => { off(v); v.ch.end(); }); } };
}
