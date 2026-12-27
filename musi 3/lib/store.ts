import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Tune } from "./autotune";
export type Post = { id?: string; text: string; image?: string; likes: number };
export type Kind = "Audio" | "MIDI" | "Instrument" | "Loop";
export type Region = { id: string; start: number; length: number };
export type Track = { id: string; name: string; kind: Kind; color: string; volume: number; mute: boolean; solo: boolean; regions: Region[]; tune?: Tune };
export const BEATS = 128;
const colors = ["#A855F7", "#22D3EE", "#FB923C", "#E879F9", "#4ADE80"];
const uid = () => Math.random().toString(36).slice(2, 9);
const make = (name: string, kind: Kind, i: number, spans: number[][]): Track => ({
  id: uid(), name, kind, color: colors[i % 5], volume: 0.7, mute: false, solo: false,
  regions: spans.map(([start, length]) => ({ id: uid(), start, length })) });
export type Project = { id: string; name: string; bpm: number; tracks: Track[] };
type State = {
  id: string; name: string; tracks: Track[]; past: Track[][]; future: Track[][];
  bpm: number; master: number; metronome: boolean; playing: boolean; position: number; zoom: number; snap: number;
  reverb: number; tone: number; projects: Project[]; posts: Post[];
  me: { name: string; bio: string; pronouns?: string; avatar?: string; location?: string };
  uploads: { id: string; name: string }[]; liked: string[]; comments: Record<string, string[]>;
  startFrom: (name: string, bpm: number, track: { id?: string; name: string; kind: Kind; color: string; length?: number }) => string;
  set: (s: Partial<State>) => void; commit: () => void; undo: () => void; redo: () => void;
  patch: (id: string, p: Partial<Track>) => void; move: (id: string, region: string, start: number) => void;
  addTrack: (k: Kind, name?: string, empty?: boolean) => string; newProject: () => string; open: (p: Project) => void;
};
const blank = { past: [], future: [], position: 0 };
export const useStudio = create<State>()(persist((set, get) => ({
  id: "", name: "Untitled project", tracks: [], ...blank, bpm: 120, master: 0.8, metronome: false, playing: false,
  zoom: 28, snap: 1, reverb: 0.15, tone: 16000, projects: [], posts: [], me: { name: "You", bio: "Tell people about your music." }, uploads: [], liked: [], comments: {},
  startFrom: (name, bpm, t) => {
    const id = get().newProject(), trackId = t.id ?? uid();
    set({ name, bpm, tracks: [{ id: trackId, name: t.name, kind: t.kind, color: t.color, volume: 0.7, mute: false, solo: false, regions: [{ id: uid(), start: 0, length: t.length ?? 16 }] }] });
    return id;
  },
  set: (s) => set(s),
  commit: () => set({ past: [...get().past.slice(-49), get().tracks], future: [] }),
  undo: () => { const { past, future, tracks } = get(); if (past.length) set({ tracks: past[past.length - 1], past: past.slice(0, -1), future: [tracks, ...future] }); },
  redo: () => { const { past, future, tracks } = get(); if (future.length) set({ tracks: future[0], future: future.slice(1), past: [...past, tracks] }); },
  patch: (id, p) => set({ tracks: get().tracks.map((t) => (t.id === id ? { ...t, ...p } : t)) }),
  move: (id, region, start) => set({ tracks: get().tracks.map((t) => t.id !== id ? t : { ...t, regions: t.regions.map((r) => r.id === region ? { ...r, start } : r) }) }),
  addTrack: (k, name, empty) => {
    if (!get().id) set({ id: uid() });
    get().commit(); const n = get().tracks.length, t = make(name ?? `${k} ${n + 1}`, k, n, empty ? [] : [[0, 8]]);
    set({ tracks: [...get().tracks, t] }); return t.id;
  },
  newProject: () => { const id = uid(); set({ id, name: "Untitled project", tracks: [], bpm: 120, ...blank }); return id; },
  open: (p) => set({ id: p.id, name: p.name, bpm: p.bpm, tracks: p.tracks, ...blank }),
}), { name: "musi-v2", partialize: (s) => ({ id: s.id, name: s.name, bpm: s.bpm, tracks: s.tracks, projects: s.projects, posts: s.posts, me: s.me, uploads: s.uploads, liked: s.liked, comments: s.comments }) }));
// Autosave the open project.
useStudio.subscribe((s, old) => {
  if (!s.id || (s.id === old.id && s.tracks === old.tracks && s.name === old.name && s.bpm === old.bpm)) return;
  const p = { id: s.id, name: s.name, bpm: s.bpm, tracks: s.tracks };
  useStudio.setState({ projects: [p, ...s.projects.filter((x) => x.id !== s.id)] });
});
export const audible = (t: Track, all: Track[]) => !t.mute && (t.solo || !all.some((x) => x.solo));
