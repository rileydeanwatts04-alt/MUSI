import type { Kind, Region, Track } from "./store";
// s = when it starts, l = how long (both in 16ths), p = MIDI pitch, v = loudness from 0 to 1.
export type Note = { s: number; l: number; p: number; v: number };
export type Inst = "kit" | "808" | "bass" | "keys" | "pad" | "pluck" | "lead" | "bell" | "guitar" | "riser";
export type Part = "drums" | "bass" | "chords" | "melody" | "counter" | "fx";
export type Pattern = { inst: Inst; part: Part; len: number; swing: number; notes: Note[] };
export type Fx = { reverb: number; tone: number; delay: number; drive: number; ratio: number };
export type Music = { genre: string; root: number; minor: boolean };
export type Shape = "song" | "vocal" | "drop" | "loop";
export type Bundle = { name: string; bpm: number; music: Music; tracks: Track[]; fx: Fx };

export const INSTS: Record<Inst, string> = { kit: "Drum kit", "808": "808 bass", bass: "Synth bass", keys: "Keys", pad: "Soft pad", pluck: "Pluck", lead: "Lead", bell: "Bells", guitar: "Guitar", riser: "Riser" };
export const KEYS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const DRUMS: [number, string][] = [[46, "Open hat"], [42, "Hi-hat"], [51, "Shaker"], [39, "Clap"], [38, "Snare"], [36, "Kick"]];
export const keyName = (m?: Music) => (m ? `${KEYS[m.root]} ${m.minor ? "minor" : "major"}` : "");
export const parseKey = (t: string) => ({ root: Math.max(0, KEYS.indexOf(t.split(" ")[0])), minor: !t.endsWith("major") });
export const FX: Fx = { reverb: 0.15, tone: 16000, delay: 0, drive: 0, ratio: 4 };

type Spec = { name: string; mood: string; genre: string; bpm: number; key: string; prog: number[]; kick: string; snare: string; hat: string; open?: string; clap?: boolean; rolls?: number; swing?: number; bass: "long" | "eight" | "off" | "kick"; low: Inst; chords: Inst; feel: "hold" | "stab" | "strum" | "arp"; top: Inst; busy: number; fx: Partial<Fx>; art: string };
export const PRESETS: Spec[] = [
  { name: "Night Shift", genre: "Trap", mood: "Dark", bpm: 142, key: "F minor", prog: [0, 0, 5, 4], kick: "x......x..x.....", snare: "........x.......", hat: "x.x.x.x.x.x.x.x.", clap: true, rolls: 3, bass: "kick", low: "808", chords: "pad", feel: "hold", top: "bell", busy: 0.45, fx: { reverb: 0.25, drive: 0.06 }, art: "purple" },
  { name: "Slow Burn", genre: "R&B", mood: "Late night", bpm: 86, key: "Eb minor", prog: [3, 4, 2, 5], kick: "x.....x...x.....", snare: "....x.......x...", hat: "x.xxx.x.x.xxx.x.", swing: 0.22, bass: "long", low: "808", chords: "keys", feel: "stab", top: "guitar", busy: 0.35, fx: { reverb: 0.3, tone: 9000 }, art: "pink" },
  { name: "Garage Door", genre: "Indie", mood: "Bright", bpm: 124, key: "D major", prog: [0, 4, 5, 3], kick: "x...x.x.x...x...", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", open: "..............x.", bass: "eight", low: "bass", chords: "guitar", feel: "strum", top: "lead", busy: 0.4, fx: { reverb: 0.22, drive: 0.05 }, art: "red" },
  { name: "Sugar Crash", genre: "Hyperpop", mood: "Hyper", bpm: 160, key: "A major", prog: [3, 4, 5, 0], kick: "x..x..x.x..x..x.", snare: "....x.......x..x", hat: "x.x.xxx.x.x.xxx.", clap: true, rolls: 2, bass: "kick", low: "808", chords: "pluck", feel: "stab", top: "lead", busy: 0.65, fx: { drive: 0.14, reverb: 0.18, delay: 0.15 }, art: "pink" },
  { name: "Rainy Window", genre: "Lo-fi", mood: "Sleepy", bpm: 78, key: "C minor", prog: [3, 6, 2, 5], kick: "x......x.x......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", swing: 0.32, bass: "long", low: "bass", chords: "keys", feel: "stab", top: "bell", busy: 0.3, fx: { tone: 4200, reverb: 0.25, drive: 0.04 }, art: "ocean" },
  { name: "Warehouse", genre: "House", mood: "Driving", bpm: 124, key: "G minor", prog: [0, 0, 3, 4], kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x.", open: "..x...x...x...x.", clap: true, bass: "off", low: "bass", chords: "keys", feel: "stab", top: "pluck", busy: 0.45, fx: { reverb: 0.2, delay: 0.12 }, art: "teal" },
  { name: "Cold Block", genre: "Drill", mood: "Aggressive", bpm: 142, key: "C# minor", prog: [0, 5, 3, 4], kick: "x..x......x..x..", snare: "......x.......x.", hat: "x..x..x.x..x..x.", rolls: 2, bass: "kick", low: "808", chords: "pad", feel: "hold", top: "bell", busy: 0.55, fx: { reverb: 0.2, drive: 0.1 }, art: "purple" },
  { name: "Kitchen Table", genre: "Singer-Songwriter", mood: "Warm", bpm: 92, key: "G major", prog: [0, 3, 5, 4], kick: "x.......x.x.....", snare: "....x.......x...", hat: "..x...x...x...x.", swing: 0.08, bass: "long", low: "bass", chords: "guitar", feel: "arp", top: "keys", busy: 0.3, fx: { reverb: 0.25, tone: 11000 }, art: "red" },
  { name: "Glass Machines", genre: "Experimental", mood: "Strange", bpm: 108, key: "F# minor", prog: [0, 1, 6, 2], kick: "x....x....x....x", snare: "...x.......x....", hat: "x..x.x..x..x.x..", rolls: 1, bass: "long", low: "808", chords: "pad", feel: "hold", top: "bell", busy: 0.6, fx: { delay: 0.35, reverb: 0.45, drive: 0.1 }, art: "ocean" },
  { name: "Neon Coast", genre: "Synthwave", mood: "Nostalgic", bpm: 104, key: "A minor", prog: [0, 5, 2, 6], kick: "x.......x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", bass: "eight", low: "bass", chords: "pad", feel: "hold", top: "lead", busy: 0.4, fx: { reverb: 0.35, delay: 0.2 }, art: "pink" },
  { name: "Golden Hour", genre: "Afrobeats", mood: "Sunny", bpm: 106, key: "Bb major", prog: [0, 3, 4, 3], kick: "x..x..x...x.....", snare: "...x..x....x..x.", hat: "x.x.x.x.x.x.x.x.", swing: 0.12, bass: "kick", low: "bass", chords: "pluck", feel: "arp", top: "guitar", busy: 0.45, fx: { reverb: 0.18, delay: 0.1 }, art: "red" },
  { name: "Fast Lane", genre: "Drum & Bass", mood: "Energetic", bpm: 174, key: "E minor", prog: [0, 0, 5, 6], kick: "x.........x.....", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", bass: "long", low: "bass", chords: "pad", feel: "hold", top: "pluck", busy: 0.5, fx: { reverb: 0.25, drive: 0.08 }, art: "teal" },
];
export const SHAPES: [Shape, string, string][] = [["song", "Full song", "Intro, verse and chorus, ready to change"], ["vocal", "Ready for vocals", "No lead melody, with an empty vocal track waiting"], ["drop", "Build and drop", "A long build into one big drop"], ["loop", "8-bar loop", "Every part at once, to jam over"]];

export const uid = () => Math.random().toString(36).slice(2, 10);
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const steps = (m: Music) => (m.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]);
// The nth note of the key, counted up from an octave.
export const pitch = (m: Music, degree: number, octave: number) => 12 * (octave + 1) + m.root + steps(m)[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7);
const fold = (p: number, low: number) => { while (p < low) p += 12; while (p >= low + 12) p -= 12; return p; };
const hits = (s: string) => Array.from(s).flatMap((c, i) => (c === "x" ? [i] : []));
export const specOf = (genre: string) => PRESETS.find((p) => p.genre === genre) ?? PRESETS[0];

// Writes a new four-bar part. The same seed always gives the same part; seed 0 is the preset itself.
export function write(part: Part, m: Music, seed: number): Pattern {
  const g = specOf(m.genre), r = dice(seed * 7919 + part.length * 31 + g.bpm), notes: Note[] = [], add = (s: number, l: number, p: number, v: number) => notes.push({ s, l, p, v: Math.round(v * 100) / 100 });
  const kicks = [0, 1, 2, 3].map((bar) => { let k = hits(g.kick); if (seed && g.genre !== "House") k = k.map((x) => (x && r() < 0.3 ? Math.min(15, x + (r() < 0.5 ? 1 : 2)) : x)); if (bar === 3 && r() < 0.6) k = [...k, 14]; return Array.from(new Set(k)); });
  let inst: Inst = "kit";
  if (part === "drums") for (let bar = 0; bar < 4; bar++) {
    const b = bar * 16;
    kicks[bar].forEach((x) => add(b + x, 1, 36, x ? 0.85 : 1));
    hits(g.snare).forEach((x) => { add(b + x, 1, 38, 0.85); if (g.clap) add(b + x, 1, 39, 0.6); });
    hits(g.hat).forEach((x) => add(b + x, 1, 42, x % 4 ? 0.42 : 0.6));
    if (g.open) hits(g.open).forEach((x) => add(b + x, 1, 46, 0.4));
    for (let i = 0; i < (g.rolls ?? 0); i++) if (r() < 0.55) { const at = b + [3, 7, 11, 13, 15][Math.floor(r() * 5)]; add(at + 0.5, 0.5, 42, 0.38); if (r() < 0.5) add(at, 0.5, 42, 0.38); }
    if (seed && r() < 0.6) add(b + [2, 6, 10][Math.floor(r() * 3)], 1, 51, 0.35);
    if (bar === 3) [13, 14, 15].forEach((x) => r() < 0.5 && add(b + x, 1, 38, 0.35 + r() * 0.3));
  }
  if (part === "bass") { inst = g.low; for (let bar = 0; bar < 4; bar++) {
    const b = bar * 16, root = fold(pitch(m, g.prog[bar], 2), 31);
    if (g.bass === "long") { add(b, 10, root, 0.9); add(b + (r() < 0.5 ? 10 : 12), 4, r() < 0.4 ? fold(pitch(m, g.prog[bar] + 4, 2), 31) : root, 0.7); }
    if (g.bass === "eight") for (let i = 0; i < 16; i += 2) add(b + i, 1.8, i === 14 && r() < 0.6 ? fold(pitch(m, g.prog[bar] + 4, 2), 31) : root, i % 4 ? 0.65 : 0.85);
    if (g.bass === "off") for (let i = 2; i < 16; i += 4) { add(b + i, 1.6, root, 0.9); if (r() < 0.35) add(b + i + 1, 0.9, root + 12, 0.5); }
    if (g.bass === "kick") { const k = kicks[bar].slice().sort((a, c) => a - c); k.forEach((x, i) => add(b + x, Math.min(8, (k[i + 1] ?? 16) - x), i && r() < 0.25 ? root + 12 : root, 0.9)); }
  } }
  if (part === "chords") { inst = g.chords; const low = inst === "guitar" ? 52 : 55; for (let bar = 0; bar < 4; bar++) {
    const b = bar * 16, chord = [0, 2, 4, 6].slice(0, ["Indie", "Drill", "Trap"].includes(m.genre) ? 3 : 4).map((d) => fold(pitch(m, g.prog[bar] + d, 4), low)).sort((a, c) => a - c);
    if (g.feel === "hold") chord.forEach((p) => add(b, 15.5, p, 0.6));
    if (g.feel === "stab") { const at = seed ? [0, [3, 6, 7][Math.floor(r() * 3)], [10, 11][Math.floor(r() * 2)]] : [0, 6, 10]; at.forEach((x, i) => chord.forEach((p) => add(b + x, i ? 2.5 : 4, p, i ? 0.5 : 0.65))); }
    if (g.feel === "strum") [0, 4, 6, 10, 12, 14].forEach((x) => (!seed || r() < 0.85) && chord.forEach((p, i) => add(b + x + i * 0.1, 2, p, x % 4 ? 0.42 : 0.6)));
    if (g.feel === "arp") { const order = seed % 2 ? [2, 1, 0, 1] : [0, 1, 2, 3]; for (let i = 0; i < 8; i++) add(b + i * 2, 3, chord[order[i % 4] % chord.length] + (i > 5 && r() < 0.4 ? 12 : 0), i % 4 ? 0.5 : 0.65); }
  } }
  if (part === "melody" || part === "counter") {
    const second = part === "counter"; inst = second ? (g.top === "bell" ? "pluck" : "bell") : g.top;
    // One short idea, repeated with small changes, is what makes a tune stick.
    const busy = second ? g.busy * 0.6 : g.busy, idea: { x: number; d: number }[] = []; let d = [0, 2, 4][Math.floor(r() * 3)];
    for (let x = second ? 2 : 0; x < 16; x += 2) if ((!second && x === 0) || r() < busy) { idea.push({ x, d }); d = Math.max(-2, Math.min(8, d + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)])); }
    if (!idea.length) idea.push({ x: 6, d: 4 });
    for (let bar = 0; bar < 4; bar++) idea.forEach((n, i) => {
      if (bar === 3 && i > idea.length / 2) return;
      const strong = n.x % 8 === 0, want = n.d + (bar === 2 ? 1 : 0), deg = strong ? g.prog[bar] + [0, 2, 4][((want % 3) + 3) % 3] : want;
      add(bar * 16 + n.x, bar === 3 && i >= Math.floor(idea.length / 2) ? 6 : Math.min(4, (idea[i + 1]?.x ?? 16) - n.x), fold(pitch(m, deg, second ? 6 : 5), second ? 74 : 66), strong ? 0.7 : 0.55);
    });
  }
  if (part === "fx") { inst = "riser"; add(0, 16, 60, 0.6); }
  notes.sort((a, b) => a.s - b.s);
  return { inst, part, len: part === "fx" ? 16 : 64, swing: g.swing ?? 0, notes };
}

const LOOK: Record<Part, [string, string, Kind, number, number]> = { drums: ["Drums", "#A855F7", "Loop", 0.7, 0], bass: ["Bass", "#22D3EE", "MIDI", 0.62, 0], chords: ["Chords", "#E879F9", "MIDI", 0.5, -0.15], melody: ["Melody", "#FB923C", "MIDI", 0.5, 0.15], counter: ["Counter-melody", "#4ADE80", "MIDI", 0.4, -0.35], fx: ["Riser", "#F43F5E", "Loop", 0.4, 0] };
const spans: Record<Shape, Record<Part, number[][]>> = {
  song: { drums: [[16, 64], [96, 32]], bass: [[16, 64], [96, 32]], chords: [[0, 128]], melody: [[48, 32], [80, 48]], counter: [[96, 32]], fx: [[44, 4], [92, 4]] },
  vocal: { drums: [[16, 64], [96, 32]], bass: [[16, 64], [96, 32]], chords: [[0, 128]], melody: [], counter: [[48, 32], [96, 32]], fx: [[44, 4], [92, 4]] },
  drop: { drums: [[64, 64]], bass: [[64, 64]], chords: [[0, 60], [64, 64]], melody: [[32, 28], [64, 64]], counter: [[96, 32]], fx: [[56, 4], [60, 4]] },
  loop: { drums: [[0, 32]], bass: [[0, 32]], chords: [[0, 32]], melody: [[0, 32]], counter: [], fx: [] },
};
export const region = (start: number, length: number): Region => ({ id: uid(), start, length });
export function makeTrack(part: Part, m: Music, seed: number, at: number[][]): Track {
  const [name, color, kind, volume, pan] = LOOK[part];
  return { id: uid(), name, color, kind, volume, pan, mute: false, solo: false, regions: at.map(([s, l]) => region(s, l)), pattern: write(part, m, seed) };
}
export function bundle(genre: string, shape: Shape, seed = 0): Bundle {
  const g = specOf(genre), music = { genre: g.genre, ...parseKey(g.key) };
  const tracks = (["drums", "bass", "chords", "melody", "counter", "fx"] as Part[]).filter((p) => spans[shape][p].length).map((p) => makeTrack(p, music, seed, spans[shape][p]));
  if (shape === "vocal") tracks.push({ id: uid(), name: "Vocals", color: "#F472B6", kind: "Audio", volume: 0.85, pan: 0, mute: false, solo: false, regions: [] });
  return { name: g.name, bpm: g.bpm, music, tracks, fx: { ...FX, ...g.fx } };
}
// New parts in the same key, tempo and sounds. Recordings and your arrangement stay as they are.
export const evolve = (tracks: Track[], m: Music, seed: number) => tracks.map((t) => (t.pattern && t.pattern.part !== "fx" ? { ...t, pattern: { ...write(t.pattern.part, m, seed), inst: t.pattern.inst, swing: t.pattern.swing } } : t));
// Fresh ids, so opening the same shared project twice never overwrites another one.
export const fresh = (tracks: Track[]) => tracks.map((t) => { const id = uid(); return { ...t, id, regions: t.regions.map((r) => ({ ...r, id: uid(), buf: r.buf ?? (t.kind === "Audio" ? t.id : undefined) })) }; });

// A standard MIDI file with one track per part, for use in any other music app.
export function midi(name: string, bpm: number, tracks: Track[]) {
  const num = (n: number, size: number) => Array.from({ length: size }, (_, i) => (n >> (8 * (size - 1 - i))) & 255), text = (t: string) => Array.from(new TextEncoder().encode(t));
  const wait = (n: number) => { const o = [n & 127]; while ((n >>= 7)) o.unshift((n & 127) | 128); return o; }, chunk = (id: string, b: number[]) => [...text(id), ...num(b.length, 4), ...b], label = (t: string) => { const b = text(t.slice(0, 60)); return [0, 255, 3, ...wait(b.length), ...b]; };
  const parts = tracks.filter((t) => t.pattern && t.pattern.inst !== "riser"), out = [chunk("MTrk", [...label(name), 0, 255, 0x51, 3, ...num(Math.round(6e7 / bpm), 3), 0, 255, 0x2f, 0])];
  parts.forEach((t, i) => {
    const p = t.pattern!, ch = p.inst === "kit" ? 9 : i % 9, ev: [number, number[]][] = [];
    for (const r of t.regions) for (let from = -(((r.offset ?? 0) * 4) % p.len); from < r.length * 4; from += p.len) for (const n of p.notes) { const s = from + n.s; if (s < 0 || s >= r.length * 4) continue; const on = Math.round((r.start * 4 + s) * 120), off = Math.round((r.start * 4 + Math.min(r.length * 4, s + n.l)) * 120); ev.push([on, [0x90 | ch, n.p, Math.max(1, Math.round(n.v * 127))]], [Math.max(on + 1, off - 1), [0x80 | ch, n.p, 0]]); }
    ev.sort((a, b) => a[0] - b[0]); let last = 0; const body = ev.flatMap(([at, b]) => { const o = [...wait(at - last), ...b]; last = at; return o; });
    out.push(chunk("MTrk", [...label(t.name), ...body, 0, 255, 0x2f, 0]));
  });
  return new Blob([new Uint8Array([...chunk("MThd", [...num(1, 2), ...num(out.length, 2), ...num(480, 2)]), ...out.flat()])], { type: "audio/midi" });
}
