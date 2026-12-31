import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Tune } from "./autotune";
import { FX, type Bundle, type Fx, type Music, type Pattern } from "./music";
export type Post = { id?: string; text: string; image?: string; likes: number };
export type Kind = "Audio" | "MIDI" | "Instrument" | "Loop";
export type Region = { id: string; start: number; length: number; offset?: number; buf?: string; loop?: boolean; fadeIn?: number; fadeOut?: number; gain?: number };
export type Prefs = { accent: string; bg?: string; bpm: number; mic: string; clean: boolean };
export type Track = { id: string; name: string; kind: Kind; color: string; volume: number; mute: boolean; solo: boolean; regions: Region[]; tune?: Tune; pan?: number; sound?: string; pattern?: Pattern };
export const BEATS = 128;
const colors = ["#A855F7", "#22D3EE", "#FB923C", "#E879F9", "#4ADE80"];
const uid = () => Math.random().toString(36).slice(2, 9);
const make = (name: string, kind: Kind, i: number, spans: number[][]): Track => ({
  id: uid(), name, kind, color: colors[i % 5], volume: 0.7, mute: false, solo: false,
  regions: spans.map(([start, length]) => ({ id: uid(), start, length })) });
// collab and base say which shared project and saved version this copy came from.
export type Project = { id: string; name: string; bpm: number; tracks: Track[]; music?: Music; fx?: Fx; collab?: string; base?: string };
type State = {
  music?: Music; collab?: string; base?: string; start: (b: Bundle, link?: { collab?: string; base?: string }) => string;
  id: string; name: string; tracks: Track[]; past: Track[][]; future: Track[][];
  bpm: number; master: number; metronome: boolean; playing: boolean; position: number; zoom: number; snap: number;
  prefs: Prefs; loaded: number; delay: number; drive: number; laneHeight: number; reverb: number; tone: number; ratio: number; loop: boolean; projects: Project[]; posts: Post[];
  reports: { id: string; postId: string; who: string; text: string; reason: string; done?: boolean }[]; hidden: string[]; announcement: string;
  badges: Record<string, string[]>;
  stories: { image: string; at: number }[]; saved: string[]; follows: string[];
  me: { name: string; bio: string; pronouns?: string; avatar?: string; location?: string; tags?: string[] };
  uploads: { id: string; name: string }[]; liked: string[]; comments: Record<string, string[]>;
  startFrom: (name: string, bpm: number, track: { id?: string; name: string; kind: Kind; color: string; length?: number }) => string;
  set: (s: Partial<State>) => void; commit: () => void; undo: () => void; redo: () => void;
  patch: (id: string, p: Partial<Track>) => void; move: (id: string, region: string, start: number) => void;
  addTrack: (k: Kind, name?: string, empty?: boolean) => string; newProject: () => string; removeTrack: (id: string) => void; removeProject: (id: string) => void; open: (p: Project) => void;
};
const blank = { past: [], future: [], position: 0 };
export const useStudio = create<State>()(persist((set, get) => ({
  id: "", name: "Untitled project", tracks: [], ...blank, bpm: 120, master: 0.8, metronome: false, playing: false,
  zoom: 14, snap: 1, prefs: { accent: "168 85 247", bpm: 120, mic: "", clean: true }, loaded: 0, delay: 0, drive: 0, laneHeight: 84, reverb: 0.15, tone: 16000, ratio: 4, loop: false, projects: [], reports: [], hidden: [], announcement: "", badges: {}, stories: [], saved: [], follows: [], posts: [], me: { name: "You", bio: "Tell people about your music." }, uploads: [], liked: [], comments: {},
  startFrom: (name, bpm, t) => {
    const id = get().newProject(), trackId = t.id ?? uid();
    set({ name, bpm, tracks: [{ id: trackId, name: t.name, kind: t.kind, color: t.color, volume: 0.7, mute: false, solo: false, regions: [{ id: uid(), start: 0, length: t.length ?? 16 }] }] });
    return id;
  },
  start: (b, link) => { const id = uid(); set({ id, name: b.name, bpm: b.bpm, tracks: b.tracks, music: b.music, ...FX, ...b.fx, collab: undefined, base: undefined, ...link, ...blank }); return id; },
  set: (s) => set(s),
  commit: () => set({ past: [...get().past.slice(-49), get().tracks], future: [] }),
  undo: () => { const { past, future, tracks } = get(); if (past.length) set({ tracks: past[past.length - 1], past: past.slice(0, -1), future: [tracks, ...future] }); },
  redo: () => { const { past, future, tracks } = get(); if (future.length) set({ tracks: future[0], future: future.slice(1), past: [...past, tracks] }); },
  patch: (id, p) => set({ tracks: get().tracks.map((t) => (t.id === id ? { ...t, ...p } : t)) }),
  move: (id, region, start) => set({ tracks: get().tracks.map((t) => t.id !== id ? t : { ...t, regions: t.regions.map((r) => r.id === region ? { ...r, start } : r) }) }),
  addTrack: (k, name, empty) => {
    if (!get().id) set({ id: uid() });
    get().commit(); const n = get().tracks.length, t = make(name ?? `${k} ${n + 1}`, k, n, empty || k === "Audio" ? [] : [[0, 8]]);
    set({ tracks: [...get().tracks, t] }); return t.id;
  },
  removeTrack: (id) => { get().commit(); set({ tracks: get().tracks.filter((t) => t.id !== id) }); },
  removeProject: (id) => set({ projects: get().projects.filter((p) => p.id !== id), ...(get().id === id ? { id: "", name: "Untitled project", tracks: [], ...blank } : {}) }),
  newProject: () => { const id = uid(); set({ id, name: "Untitled project", tracks: [], bpm: get().prefs.bpm, music: { genre: "Trap", root: 0, minor: true }, collab: undefined, base: undefined, ...FX, ...blank }); return id; },
  open: (p) => set({ id: p.id, name: p.name, bpm: p.bpm, tracks: p.tracks, music: p.music, collab: p.collab, base: p.base, ...FX, ...p.fx, ...blank }),
}), { name: "musi-v2", partialize: (s) => ({ id: s.id, name: s.name, bpm: s.bpm, tracks: s.tracks, music: s.music, collab: s.collab, base: s.base, reverb: s.reverb, tone: s.tone, delay: s.delay, drive: s.drive, ratio: s.ratio, projects: s.projects, posts: s.posts, reports: s.reports, hidden: s.hidden, announcement: s.announcement, badges: s.badges, stories: s.stories, saved: s.saved, follows: s.follows, prefs: s.prefs, snap: s.snap, zoom: s.zoom, laneHeight: s.laneHeight, me: s.me, uploads: s.uploads, liked: s.liked, comments: s.comments }) }));
// Autosave the open project.
useStudio.subscribe((s, old) => {
  if (!s.id || (s.id === old.id && s.tracks === old.tracks && s.name === old.name && s.bpm === old.bpm && s.music === old.music && s.base === old.base && s.reverb === old.reverb && s.tone === old.tone && s.delay === old.delay && s.drive === old.drive && s.ratio === old.ratio)) return;
  const p: Project = { id: s.id, name: s.name, bpm: s.bpm, tracks: s.tracks, music: s.music, collab: s.collab, base: s.base, fx: { reverb: s.reverb, tone: s.tone, delay: s.delay, drive: s.drive, ratio: s.ratio } };
  useStudio.setState({ projects: [p, ...s.projects.filter((x) => x.id !== s.id)] });
});
export const audible = (t: Track, all: Track[]) => !t.mute && (t.solo || !all.some((x) => x.solo));
