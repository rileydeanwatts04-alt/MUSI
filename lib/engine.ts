import { autotune, type Tune } from "./autotune";
import type { Inst, Note } from "./music";
import { audible, BEATS, useStudio, type Track } from "./store";
let ctx: AudioContext, timer: number, frame: number, out: GainNode, filter: BiquadFilterNode, wet: GainNode, comp: DynamicsCompressorNode;
const originals = new Map<string, AudioBuffer>(), buffers = new Map<string, AudioBuffer>(), sources = new Set<AudioBufferSourceNode>(), gains = new Map<GainNode, string>(), applied = new Map<string, string>();
function init() {
  if (ctx) return;
  ctx = new AudioContext(); out = ctx.createGain(); filter = ctx.createBiquadFilter(); wet = ctx.createGain(); comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.connect(ctx.destination); meter = ctx.createAnalyser(); meter.fftSize = 256; meter.smoothingTimeConstant = 0.8; comp.connect(meter);
  hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const verb = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  verb.buffer = ir; const quiet = ctx.createGain(); quiet.gain.value = 0.5; shaper = ctx.createWaveShaper(); out.connect(shaper).connect(filter).connect(comp);
  const line = ctx.createDelay(2), back = ctx.createGain(); echo = ctx.createGain(); echo.gain.value = 0; back.gain.value = 0.35; line.delayTime.value = 0.33;
  filter.connect(echo).connect(line).connect(comp); line.connect(back).connect(line); filter.connect(wet).connect(verb).connect(quiet).connect(comp);
}
let meter: AnalyserNode, hiss: AudioBuffer;
export const levels = (into: Uint8Array<ArrayBuffer>) => { if (meter) meter.getByteFrequencyData(into); };
export const recordingBlob = (id: string) => store<Blob | undefined>("readonly", (s) => s.get(id));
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
const ctxDecode = async (b: Blob) => { init(); return ctx.decodeAudioData(await b.arrayBuffer()); };
export const bufferOf = (id: string) => buffers.get(id);
export async function addRecording(id: string, blob: Blob) {
  init(); const b = await ctx.decodeAudioData(await blob.arrayBuffer()); originals.set(id, b); buffers.set(id, b); useStudio.setState({ loaded: useStudio.getState().loaded + 1 }); await store("readwrite", (s) => s.put(blob, id)); return b.duration;
}
const oscs = new Set<OscillatorNode>(), buses = new Map<string, StereoPannerNode>();
let dest: AudioNode | undefined, shaper: WaveShaperNode, echo: GainNode, drive = -1;
function bus(t: Track) {
  let p = buses.get(t.id);
  if (!p) { p = ctx.createStereoPanner(); p.connect(out); buses.set(t.id, p); }
  p.pan.value = t.pan ?? 0; return p;
}
function setDrive(amount: number) {
  if (amount === drive) return;
  drive = amount;
  const k = amount * 40;
  shaper.curve = k ? Float32Array.from({ length: 1024 }, (_, i) => { const x = i / 511.5 - 1; return ((1 + k) * x) / (1 + k * Math.abs(x)); }) : null;
}
function tone(freq: number, at: number, len: number, gain: number, type: OscillatorType = "sine") {
  if (gain <= 0) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g).connect(dest ?? out); o.start(at); o.stop(at + len); oscs.add(o); o.onended = () => oscs.delete(o);
}
// One shaped note: wave, attack, release and an optional filter that closes as the note fades.
function ring(freq: number, at: number, len: number, gain: number, type: OscillatorType, o: { attack?: number; release?: number; cut?: number; to?: number; detune?: number; hold?: number } = {}) {
  const osc = ctx.createOscillator(), g = ctx.createGain(), a = o.attack ?? 0.004, rel = o.release ?? 0.08, stop = at + len + rel; let last: AudioNode = osc;
  osc.type = type; osc.frequency.value = freq; osc.detune.value = o.detune ?? 0;
  if (o.cut) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(o.cut, at); f.frequency.exponentialRampToValueAtTime(Math.max(80, o.to ?? o.cut), at + len); osc.connect(f); last = f; }
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * (o.hold ?? 0.4)), at + Math.max(a + 0.01, len)); g.gain.exponentialRampToValueAtTime(0.0001, stop);
  last.connect(g).connect(dest ?? out); osc.start(at); osc.stop(stop + 0.01); oscs.add(osc); osc.onended = () => oscs.delete(osc); return osc;
}
function noise(at: number, len: number, gain: number, type: BiquadFilterType, freq: number, to = freq, rise = false) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(rise ? 0.001 : gain, at); g.gain.exponentialRampToValueAtTime(rise ? gain : 0.001, at + len); s.connect(f).connect(g).connect(dest ?? out); s.start(at, Math.random() * 0.5); s.stop(at + len + 0.01); sources.add(s); s.onended = () => sources.delete(s);
}
function hit(inst: Inst, n: Note, at: number, len: number, v: number) {
  const f = 440 * 2 ** ((n.p - 69) / 12); if (v <= 0.001) return;
  if (inst === "kit") {
    if (n.p === 36) { const o = ring(48, at, 0.2, v, "sine", { release: 0.12, hold: 0.25 }); o.frequency.setValueAtTime(170, at); o.frequency.exponentialRampToValueAtTime(48, at + 0.07); noise(at, 0.012, v * 0.25, "highpass", 2500); }
    else if (n.p === 38) { const o = ring(190, at, 0.07, v * 0.45, "triangle", { release: 0.05 }); o.frequency.exponentialRampToValueAtTime(140, at + 0.07); noise(at, 0.17, v * 0.5, "highpass", 1600); }
    else if (n.p === 39) [0, 0.011, 0.023].forEach((d, i) => noise(at + d, i === 2 ? 0.15 : 0.015, v * 0.45, "bandpass", 1500));
    else noise(at, n.p === 46 ? 0.24 : n.p === 51 ? 0.07 : 0.045, v * 0.32, "highpass", n.p === 51 ? 5000 : 7500);
  }
  else if (inst === "808") { const o = ring(f, at, len, v * 0.75, "sine", { release: 0.12, hold: 0.7 }); o.frequency.setValueAtTime(f * 2.2, at); o.frequency.exponentialRampToValueAtTime(f, at + 0.05); ring(f * 2, at, len * 0.6, v * 0.09, "triangle", { hold: 0.2 }); }
  else if (inst === "bass") { ring(f, at, len, v * 0.34, "sawtooth", { cut: 900, to: 260, hold: 0.7 }); ring(f, at, len, v * 0.35, "sine", { hold: 0.8 }); }
  else if (inst === "keys") { ring(f, at, len + 0.15, v * 0.24, "sine", { release: 0.35, hold: 0.3 }); ring(f * 2, at, 0.25, v * 0.07, "sine", { release: 0.2, hold: 0.1 }); ring(f, at, len, v * 0.07, "triangle", { release: 0.3, hold: 0.2 }); }
  else if (inst === "pad") [-9, 8].forEach((d) => ring(f, at, len, v * 0.085, "sawtooth", { attack: 0.25, release: 0.5, cut: 700, to: 1500, detune: d, hold: 0.9 }));
  else if (inst === "pluck") { ring(f, at, 0.16, v * 0.26, "sawtooth", { cut: 4200, to: 500, release: 0.12, hold: 0.12 }); ring(f, at, 0.2, v * 0.12, "square", { cut: 2000, to: 400, hold: 0.1, detune: 6 }); }
  else if (inst === "lead") [-6, 6].forEach((d) => ring(f, at, len, v * 0.14, "sawtooth", { attack: 0.012, cut: 3600, to: 1800, detune: d, hold: 0.7, release: 0.12 }));
  else if (inst === "bell") { ring(f, at, 0.35, v * 0.22, "sine", { release: 0.7, hold: 0.25 }); ring(f * 2.76, at, 0.12, v * 0.06, "sine", { release: 0.25, hold: 0.1 }); }
  else if (inst === "guitar") { ring(f, at, len * 0.8, v * 0.2, "triangle", { release: 0.25, hold: 0.25 }); ring(f, at, 0.3, v * 0.09, "sawtooth", { cut: 2600, to: 600, release: 0.2, hold: 0.15 }); }
  else noise(at, len, v * 0.5, "bandpass", 400, 7000, true);
}
// Placeholder synth parts for older projects, chosen by track color so each demo track sounds different.
function voice(t: Track, step: number, at: number, v: number) {
  const beat = step % 4 === 0, n = Math.floor(step / 4) % 4;
  if ((t.sound ?? t.color) === "#A855F7") { if (beat) tone(70, at, 0.18, v); else if (step % 2 === 0) tone(6000, at, 0.03, v * 0.08, "square"); }
  else if ((t.sound ?? t.color) === "#22D3EE") { if (step % 4 === 0) tone([55, 55, 65.4, 49][n], at, 0.3, v * 0.3, "sawtooth"); }
  else if ((t.sound ?? t.color) === "#FB923C") { if (step % 3 === 0) tone([440, 523, 659, 587][n], at, 0.2, v * 0.2, "triangle"); }
  else if ((t.sound ?? t.color) === "#E879F9") { if (step % 8 === 0) [220, 262, 330].forEach((f) => tone(f, at, 0.9, v * 0.12, "triangle")); }
  else if (step % 6 === 0) tone([330, 392, 440, 294][n], at, 0.35, v * 0.2);
}
export function pause() {
  clearInterval(timer); cancelAnimationFrame(frame); sources.forEach((s) => s.stop()); sources.clear(); gains.clear(); oscs.forEach((o) => o.stop()); oscs.clear(); const live = new Set(useStudio.getState().tracks.map((t) => t.id)); buses.forEach((b, id) => { if (!live.has(id)) { b.disconnect(); buses.delete(id); } }); useStudio.getState().set({ playing: false });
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
      filter.frequency.value = s.tone; wet.gain.value = s.reverb; comp.ratio.value = s.ratio; echo.gain.value = s.delay; setDrive(s.drive);
      s.tracks.forEach(bus);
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
          src.connect(fade).connect(g).connect(bus(t)); src.start(when, offset); src.stop(origin + (end - from) * spb); sources.add(src);
        }
        if (t.kind !== "Audio" && audible(t, s.tracks) && t.regions.some((r) => !buffers.has(r.buf ?? t.id) && step / 4 >= r.start && step / 4 < r.start + r.length)) {
          dest = bus(t); const p = t.pattern;
          if (!p) voice(t, step, at, t.volume * s.master);
          else for (const r of t.regions) {
            const from16 = r.start * 4, to16 = (r.start + r.length) * 4; if (step < from16 || step >= to16) continue;
            const here = (((step - from16 + (r.offset ?? 0) * 4) % p.len) + p.len) % p.len;
            for (const n of p.notes) if (Math.floor(n.s) === here) hit(p.inst, n, at + (n.s - here + (here % 2 ? p.swing : 0)) * sixteenth, Math.min(n.l, to16 - step) * sixteenth, n.v * t.volume * s.master * (r.gain ?? 1));
          }
          dest = undefined; }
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

// Plays one note, for clicking in the step editor.
export async function tap(inst: Inst, p: number) { init(); await ctx.resume(); hit(inst, { s: 0, l: 2, p, v: 0.8 }, ctx.currentTime + 0.01, 0.25, 0.6); }
// Plays the song once and captures the master output.
export async function capture() {
  init(); await ctx.resume(); pause();
  const s = useStudio.getState(), end = Math.max(0, ...s.tracks.flatMap((t) => t.regions.map((r) => r.start + r.length)));
  if (!end) throw new Error("Add some clips first.");
  const sink = ctx.createMediaStreamDestination(), rec = new MediaRecorder(sink.stream), parts: Blob[] = [];
  rec.ondataavailable = (e) => parts.push(e.data);
  const done = new Promise<void>((r) => (rec.onstop = () => r()));
  const { metronome, loop } = s;
  s.set({ position: 0, metronome: false, loop: false });
  comp.connect(sink); rec.start(); await play();
  await new Promise((r) => setTimeout(r, (end * 60000) / s.bpm + 1000));
  pause(); rec.stop(); await done; comp.disconnect(sink);
  useStudio.getState().set({ metronome, loop, position: 0 });
  return new Blob(parts, { type: rec.mimeType.split(";")[0].replace("video/", "audio/") || "audio/webm" });
}
export async function exportWav() {
  const audio = await ctxDecode(await capture());
  const n = audio.length, ch = audio.numberOfChannels, view = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const text = (at: number, v: string) => [...v].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + n * ch * 2, true); text(8, "WAVEfmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, ch, true);
  view.setUint32(24, audio.sampleRate, true); view.setUint32(28, audio.sampleRate * ch * 2, true); view.setUint16(32, ch * 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, n * ch * 2, true);
  for (let c = 0; c < ch; c++) { const d = audio.getChannelData(c); for (let i = 0; i < n; i++) view.setInt16(44 + (i * ch + c) * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true); }
  return new Blob([view], { type: "audio/wav" });
}
// Plays four bars of a preset without touching the open project. Returns how long it lasts, in seconds.
export async function audition(b: { bpm: number; tracks: Track[]; fx: { reverb: number; tone: number; delay: number; drive: number; ratio: number } }) {
  init(); pause(); await ctx.resume();
  const six = 15 / b.bpm, from = ctx.currentTime + 0.08; filter.frequency.value = b.fx.tone; wet.gain.value = b.fx.reverb; echo.gain.value = b.fx.delay; comp.ratio.value = b.fx.ratio; setDrive(b.fx.drive);
  for (const t of b.tracks) if (t.pattern && t.pattern.part !== "fx" && !t.mute) { dest = bus(t); const p = t.pattern; for (const n of p.notes) hit(p.inst, n, from + (n.s + (Math.floor(n.s) % 2 ? p.swing : 0)) * six, n.l * six, n.v * t.volume * 0.8); dest = undefined; }
  return 64 * six;
}
