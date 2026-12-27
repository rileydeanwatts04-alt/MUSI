import { autotune, type Tune } from "./autotune";
import { audible, BEATS, useStudio, type Track } from "./store";
let ctx: AudioContext, timer: number, frame: number, out: GainNode, filter: BiquadFilterNode, wet: GainNode, comp: DynamicsCompressorNode;
const originals = new Map<string, AudioBuffer>(), buffers = new Map<string, AudioBuffer>(), sources = new Set<AudioBufferSourceNode>(), gains = new Map<GainNode, string>(), applied = new Map<string, string>();
function init() {
  if (ctx) return;
  ctx = new AudioContext(); out = ctx.createGain(); filter = ctx.createBiquadFilter(); wet = ctx.createGain(); comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.connect(ctx.destination);
  const verb = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  verb.buffer = ir; out.connect(filter).connect(comp); filter.connect(wet).connect(verb).connect(ctx.destination);
}
// Recordings are kept in IndexedDB so they survive a reload.
function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open("musi-audio", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("a");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => { const r = run(open.result.transaction("a", mode).objectStore("a")); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); };
  });
}
export async function restore(ids: string[]) {
  for (const id of ids) {
    if (buffers.has(id)) continue;
    const blob = await store<Blob | undefined>("readonly", (s) => s.get(id));
    if (blob) { init(); const b = await ctx.decodeAudioData(await blob.arrayBuffer()); originals.set(id, b); buffers.set(id, b); useStudio.setState({ loaded: useStudio.getState().loaded + 1 }); }
  }
}
// Rebuilds a recording with autotune, or puts the original back.
export function applyTune(id: string, tune?: Tune) {
  const source = originals.get(id);
  if (!source) return false;
  const sig = tune ? `${tune.key}:${tune.strength}` : "";
  if ((applied.get(id) ?? "") === sig) return true;
  applied.set(id, sig);
  if (!tune) { buffers.set(id, source); return true; }
  const b = ctx.createBuffer(source.numberOfChannels, source.length, source.sampleRate);
  for (let c = 0; c < source.numberOfChannels; c++) b.getChannelData(c).set(autotune(source.getChannelData(c), source.sampleRate, tune));
  buffers.set(id, b); return true;
}
export const bufferOf = (id: string) => buffers.get(id);
export async function addRecording(id: string, blob: Blob) {
  init(); const b = await ctx.decodeAudioData(await blob.arrayBuffer()); originals.set(id, b); buffers.set(id, b); useStudio.setState({ loaded: useStudio.getState().loaded + 1 }); await store("readwrite", (s) => s.put(blob, id)); return b.duration;
}
const oscs = new Set<OscillatorNode>();
function tone(freq: number, at: number, len: number, gain: number, type: OscillatorType = "sine") {
  if (gain <= 0) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len); oscs.add(o); o.onended = () => oscs.delete(o);
}
// Placeholder synth parts, chosen by track color so each demo track sounds different.
function voice(t: Track, step: number, at: number, v: number) {
  const beat = step % 4 === 0, n = Math.floor(step / 4) % 4;
  if (t.color === "#A855F7") { if (beat) tone(70, at, 0.18, v); else if (step % 2 === 0) tone(6000, at, 0.03, v * 0.08, "square"); }
  else if (t.color === "#22D3EE") { if (step % 4 === 0) tone([55, 55, 65.4, 49][n], at, 0.3, v * 0.3, "sawtooth"); }
  else if (t.color === "#FB923C") { if (step % 3 === 0) tone([440, 523, 659, 587][n], at, 0.2, v * 0.2, "triangle"); }
  else if (t.color === "#E879F9") { if (step % 8 === 0) [220, 262, 330].forEach((f) => tone(f, at, 0.9, v * 0.12, "triangle")); }
  else if (step % 6 === 0) tone([330, 392, 440, 294][n], at, 0.35, v * 0.2);
}
export function pause() {
  clearInterval(timer); cancelAnimationFrame(frame); sources.forEach((s) => s.stop()); sources.clear(); gains.clear(); oscs.forEach((o) => o.stop()); oscs.clear(); useStudio.getState().set({ playing: false });
}
// Plays four bars of one built-in part, for Library and Community previews.
export async function preview(color: string, bpm: number) {
  init(); await ctx.resume(); pause();
  const t = { color } as Track, from = ctx.currentTime + 0.05;
  for (let step = 0; step < 64; step++) voice(t, step, from + (step * 15) / bpm, 0.6);
}
export async function play() {
  init(); await ctx.resume(); pause();
  const { bpm, position, set } = useStudio.getState();
  const sixteenth = 15 / bpm, origin = ctx.currentTime + 0.05, from = position >= BEATS ? 0 : position;
  let step = Math.ceil(from * 4);
  const first = step;
  set({ playing: true });
  const schedule = () => {
    const s = useStudio.getState();
    if (s.bpm !== bpm) return void play();
    for (; step < BEATS * 4; step++) {
      const at = origin + (step / 4 - from) * 4 * sixteenth;
      if (at > ctx.currentTime + 0.1) break;
      if (s.metronome && step % 4 === 0) tone(step % 16 ? 1000 : 1500, at, 0.04, s.master * 0.3);
      filter.frequency.value = s.tone; wet.gain.value = s.reverb; comp.ratio.value = s.ratio;
      // Mute, solo, volume and delete also apply to recordings that are already playing.
      gains.forEach((id, g) => { const t = s.tracks.find((x) => x.id === id); g.gain.value = t && audible(t, s.tracks) ? t.volume * s.master : 0; });
      for (const t of s.tracks) {
        const beat = step / 4, spb = 4 * sixteenth;
        for (const r of t.regions) {
          const buf = buffers.get(r.buf ?? t.id), end = r.start + r.length;
          const begins = step === first ? beat >= r.start && beat < end : r.start > beat - 0.25 && r.start <= beat && step > first;
          if (!buf || !begins) continue;
          const pos = Math.max(step === first ? beat : r.start, r.start), when = origin + (pos - from) * spb;
          let offset = ((r.offset ?? 0) + pos - r.start) * spb;
          if (r.loop) offset %= buf.duration; else if (offset >= buf.duration) continue;
          const src = ctx.createBufferSource(), fade = ctx.createGain(), g = ctx.createGain(), level = r.gain ?? 1;
          src.buffer = buf; src.loop = !!r.loop;
          const at2 = (b: number) => Math.min(1, r.fadeIn ? (b - r.start) / r.fadeIn : 1, r.fadeOut ? (end - b) / r.fadeOut : 1) * level;
          fade.gain.setValueAtTime(Math.max(0, at2(pos)), when);
          for (const b of [r.start + (r.fadeIn ?? 0), end - (r.fadeOut ?? 0), end].sort((x, y) => x - y))
            if (b > pos) fade.gain.linearRampToValueAtTime(Math.max(0, at2(b)), origin + (b - from) * spb);
          g.gain.value = audible(t, s.tracks) ? t.volume * s.master : 0; gains.set(g, t.id);
          src.connect(fade).connect(g).connect(out); src.start(when, offset); src.stop(origin + (end - from) * spb); sources.add(src);
        }
        if (t.kind !== "Audio" && audible(t, s.tracks) && t.regions.some((r) => !buffers.has(r.buf ?? t.id) && step / 4 >= r.start && step / 4 < r.start + r.length)) voice(t, step, at, t.volume * s.master);
      }
    }
  };
  const draw = () => {
    const p = from + Math.max(0, ctx.currentTime - origin) / (sixteenth * 4);
    const st = useStudio.getState(), end = Math.max(0, ...st.tracks.flatMap((t) => t.regions.map((r) => r.start + r.length)));
    if (st.loop && end && p >= end) { st.set({ position: 0 }); return void play(); }
    if (p >= BEATS) { pause(); return set({ position: 0 }); }
    set({ position: p }); frame = requestAnimationFrame(draw);
  };
  schedule(); timer = window.setInterval(schedule, 25); draw();
}
