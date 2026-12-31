import { Clock, Disc3, Headphones, Mic2, MoonStar, PartyPopper, type LucideIcon } from "lucide-react";
import type { Artist, Song } from "./explore";
export type Kind = "first" | "afterhours" | "session" | "album" | "festival" | "takeover";
export type Ev = { id: string; kind: Kind; title: string; about: string; picture: string; starts: string; ends: string; secs: number; by: Artist | null; mine: boolean; open: boolean; going: number; me: boolean; songs: number };
export type Full = Ev & { now: string; audio: string; entries: Song[] };
export const EVENTS: Record<Kind, { name: string; about: string; icon: LucideIcon; colour: string; staff: boolean }> = {
  first: { name: "First Listen", about: "Play a new song to everyone at once, with a countdown and live chat.", icon: Headphones, colour: "#7c3aed", staff: false },
  album: { name: "24-Hour Album", about: "One day to make an album together. Everyone adds a new song.", icon: Disc3, colour: "#be185d", staff: false },
  afterhours: { name: "Afterhours", about: "The late room. 10pm to 4am.", icon: MoonStar, colour: "#1e3a8a", staff: false },
  session: { name: "Sessions", about: "A challenge from the Musi team. Post something new and add it.", icon: Mic2, colour: "#0f766e", staff: true },
  festival: { name: "Festival", about: "A line-up of members, playing to everyone at the same time.", icon: PartyPopper, colour: "#c2410c", staff: true },
  takeover: { name: "Takeover", about: "One artist runs Musi for the day.", icon: Clock, colour: "#4338ca", staff: true },
};
export const state = (e: Ev, now = Date.now()) => (e.kind === "afterhours" ? (e.open ? "live" : "soon") : now < +new Date(e.starts) ? "soon" : now < +new Date(e.ends) ? "live" : "over");
export const left = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60; return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}:${String(s % 60).padStart(2, "0")}`; };
// A synced line-up: works out which song is on and how far in, from the clock alone.
export const onNow = (list: { secs?: number }[], ms: number) => { let t = ms / 1000; if (t < 0) return null; for (let i = 0; i < list.length; i++) { const s = list[i].secs ?? 0; if (t < s) return { i, at: t }; t -= s; } return null; };
