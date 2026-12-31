import { DRUMS, evolve, KEYS, keyName, makeTrack, region, write, type Fx, type Music, type Note } from "./music";
import type { Track } from "./store";
export type Song = { bpm: number; tracks: Track[]; music: Music; fx: Fx };
export type Suggestion = { say: string; next: Partial<Omit<Song, "fx">> & { fx?: Partial<Fx> } };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), r2 = (v: number) => Math.round(v * 100) / 100;
export const EXAMPLES = ["Make the drums more aggressive", "Humanize the hi-hats", "Add a rising tension before bar 17", "Write a counter-melody", "Turn this into a full song", "Make it warmer", "Busier melody", "Up two semitones"];
// Understands common studio requests by rule. It runs on this computer and doesn't use an AI service.
export function ask(text: string, song: Song): Suggestion | string {
  const q = text.toLowerCase(), { tracks, music, bpm, fx } = song, seed = Math.floor(Math.random() * 9000) + 1, has = (...w: string[]) => w.some((x) => q.includes(x));
  const part = has("drum", "beat", "kick", "snare", "hat", "clap") ? "drums" : has("bass", "808") ? "bass" : has("chord", "pad", "keys", "piano") ? "chords" : has("counter") ? "counter" : has("melod", "lead", "tune", "top line", "topline") ? "melody" : null;
  const mine = tracks.filter((t) => t.pattern && t.pattern.part === part), edit = (f: (n: Note[]) => Note[]) => tracks.map((t) => (mine.includes(t) ? { ...t, pattern: { ...t.pattern!, notes: f(t.pattern!.notes) } } : t));
  const end = Math.max(0, ...tracks.flatMap((t) => t.regions.map((r) => r.start + r.length))), names = { drums: "drums", bass: "bass", chords: "chords", counter: "counter-melody", melody: "melody" };
  const bar = /bar\s*(\d+)/.exec(q);
  if (has("riser", "tension", "build up", "build-up", "buildup", "rising", "rise ")) {
    const to = (clamp(bar ? +bar[1] : 17, 2, 33) - 1) * 4, old = tracks.find((t) => t.pattern?.part === "fx"), add = region(to - 4, 4);
    if (old?.regions.some((r) => r.start < to && r.start + r.length > to - 4)) return `There’s already a riser before bar ${to / 4 + 1}.`;
    return { say: `Add a one-bar riser that leads into bar ${to / 4 + 1}.`, next: { tracks: old ? tracks.map((t) => (t === old ? { ...t, regions: [...t.regions, add] } : t)) : [...tracks, { ...makeTrack("fx", music, 0, []), regions: [add] }] } };
  }
  if (has("full song", "arrangement", "32-bar", "32 bar", "whole song", "arrange")) {
    const plan: Record<string, number[][]> = { drums: [[16, 64], [96, 32]], bass: [[16, 64], [96, 32]], chords: [[0, 128]], melody: [[48, 32], [80, 48]], counter: [[96, 32]], fx: [[44, 4], [92, 4]] };
    if (!tracks.some((t) => t.pattern)) return "Add a preset or a part first, then I can arrange it.";
    return { say: "Spread your parts over 32 bars: intro, verse, chorus, a quiet break and a final chorus. Recordings stay where they are.", next: { tracks: tracks.map((t) => (t.pattern ? { ...t, regions: plan[t.pattern.part].map(([s, l]) => region(s, l)) } : t)) } };
  }
  if (has("counter") && !has("remove", "less")) return tracks.some((t) => t.pattern?.part === "counter") ? { say: `Write a different counter-melody in ${keyName(music)}.`, next: { tracks: edit(() => write("counter", music, seed).notes) } } : { say: `Add a counter-melody in ${keyName(music)} that answers the main tune.`, next: { tracks: [...tracks, makeTrack("counter", music, seed, end > 32 ? [[Math.min(48, end - 16), Math.min(32, end - Math.min(48, end - 16))]] : [[0, Math.max(16, end)]])] } };
  if (has("human", "loosen", "less robotic", "natural")) {
    const target = part ? mine : tracks.filter((t) => t.pattern && t.pattern.part !== "fx"), hats = has("hat"); if (!target.length) return "There’s no part like that yet.";
    const f = (n: Note) => (hats && n.p !== 42 && n.p !== 46 ? n : { ...n, s: r2(Math.floor(n.s * 2) / 2 + Math.random() * 0.14), v: r2(clamp(n.v * (0.78 + Math.random() * 0.4), 0.1, 1)) });
    return { say: `Give the ${hats ? "hi-hats" : part ? names[part] : "whole track"} small timing and volume changes, like a real player.`, next: { tracks: tracks.map((t) => (target.includes(t) ? { ...t, pattern: { ...t.pattern!, notes: t.pattern!.notes.map(f) } } : t)) } };
  }
  const move = /(up|down|higher|lower)/.exec(q), size = /(\d+|one|two|three|four|five|octave)\s*(semitone|step|tone|octave)?/.exec(q);
  if (move && (has("semitone", "octave", "key", "pitch", "transpose", "step"))) {
    const n = has("octave") ? 12 : ({ one: 1, two: 2, three: 3, four: 4, five: 5 }[size?.[1] ?? ""] ?? clamp(Number(size?.[1]) || 1, 1, 12)), by = /up|higher/.test(move[1]) ? n : -n, one = part && part !== "drums", root = (((music.root + by) % 12) + 12) % 12;
    if (one && !mine.length) return `There’s no ${names[part]} yet.`;
    return { say: `Move ${one ? `the ${names[part]}` : `everything (now ${KEYS[root]} ${music.minor ? "minor" : "major"})`} ${by > 0 ? "up" : "down"} ${n} semitone${n > 1 ? "s" : ""}. Recordings don’t change.`, next: { ...(one ? {} : { music: { ...music, root } }), tracks: tracks.map((t) => (t.pattern && !["drums", "fx"].includes(t.pattern.part) && (!one || mine.includes(t)) ? { ...t, pattern: { ...t.pattern, notes: t.pattern.notes.map((x) => ({ ...x, p: clamp(x.p + by, 24, 100) })) } } : t)) } };
  }
  const tempo = /(\d{2,3})\s*bpm/.exec(q);
  if (tempo || has("faster", "slower", "speed up", "slow down")) { const to = clamp(tempo ? +tempo[1] : bpm + (has("faster", "speed up") ? 6 : -6), 60, 200); return { say: `Change the tempo from ${bpm} to ${to} BPM.`, next: { bpm: to } }; }
  if (part && !mine.length && has("add", "write", "generate", "make", "new")) return { say: `Add ${part === "drums" ? "drums" : `a ${names[part]} part`} in ${keyName(music)}.`, next: { tracks: [...tracks, makeTrack(part, music, seed, [[0, Math.max(32, end)]])] } };
  if (part && !mine.length) return `There’s no ${names[part]} yet. Try “add ${names[part]}”.`;
  if (part && has("aggressive", "harder", "louder", "punch", "heavier", "bigger", "more energy")) return { say: `Push the ${names[part]} harder: stronger hits, a little more volume and some drive.`, next: { fx: { drive: clamp(r2(fx.drive + 0.06), 0, 0.5) }, tracks: edit((l) => { const out = l.map((n) => ({ ...n, v: r2(clamp(n.v * 1.2 + 0.03, 0, 1)) })); return part === "drums" ? [...out, ...[14, 46].filter((s) => !l.some((n) => n.p === 36 && Math.floor(n.s) === s)).map((s) => ({ s, l: 1, p: 36, v: 0.8 }))] : out; }).map((t) => (mine.some((x) => x.id === t.id) ? { ...t, volume: clamp(r2(t.volume + 0.07), 0, 1) } : t)) } };
  if (part && has("softer", "quieter", "gentle", "calmer")) return { say: `Bring the ${names[part]} down so it sits further back.`, next: { tracks: edit((l) => l.map((n) => ({ ...n, v: r2(n.v * 0.75) }))) } };
  if (part && has("busier", "more notes", "more hats", "fill")) return { say: `Add more notes to the ${names[part]}.`, next: { tracks: edit((l) => [...l, ...l.filter((n) => (part === "drums" ? n.p === 42 : true) && Math.random() < 0.35).map((n) => ({ ...n, s: (n.s + 1) % 64, l: Math.min(n.l, 1), v: r2(n.v * 0.7) }))].sort((a, b) => a.s - b.s)) } };
  if (part && has("simple", "simpler", "fewer", "less", "strip", "sparse")) return { say: `Thin out the ${names[part]} and keep the strongest notes.`, next: { tracks: edit((l) => l.filter((n) => n.s % 4 === 0 || (part === "drums" && [36, 38].includes(n.p)) || Math.random() < 0.35)) } };
  if (has("warm", "darker", "lo-fi", "lofi", "muffle")) return { say: "Soften the top end for a warmer sound.", next: { fx: { tone: clamp(Math.round(fx.tone * 0.55), 1500, 16000) } } };
  if (has("bright", "crisp", "clearer", "air")) return { say: "Open up the top end for a brighter sound.", next: { fx: { tone: clamp(Math.round(fx.tone * 1.7), 2000, 16000) } } };
  if (has("reverb", "space", "wetter", "dreamy", "bigger room", "drier", "dry")) { const d = has("less", "drier", "dry") ? -0.15 : 0.15; return { say: `${d > 0 ? "Add" : "Take away"} some reverb.`, next: { fx: { reverb: clamp(r2(fx.reverb + d), 0, 0.8) } } }; }
  if (has("echo", "delay")) return { say: `${has("less", "remove", "no ") ? "Turn down" : "Turn up"} the echo.`, next: { fx: { delay: clamp(r2(fx.delay + (has("less", "remove", "no ") ? -0.2 : 0.15)), 0, 0.8) } } };
  if (part && has("change", "different", "another", "new", "generate", "write", "again", "add")) return { say: `Write a different ${names[part]} part in ${keyName(music)}.`, next: { tracks: edit(() => write(part, music, seed).notes) } };
  if (has("variation", "evolve", "different", "surprise")) return { say: "Rewrite every part in the same key, tempo and sounds.", next: { tracks: evolve(tracks, music, seed) } };
  return "I don’t know that one yet. Try naming a part (drums, bass, chords, melody) and what to do: louder, softer, busier, simpler, different, up two semitones.";
}
export const drumName = (p: number) => DRUMS.find((d) => d[0] === p)?.[1] ?? "Drum";
