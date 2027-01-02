import { create } from "zustand";
import { call } from "./explore";
export type Ring = { id: string; name: string; avatar: string; n: number; fresh: number; mine: boolean; musi?: boolean; runs?: boolean };
export type Story = { id: string; kind: "photo" | "video" | "words"; image: string; video: string; words: string; look: string; who: string; at: string; ends: string; seen: boolean; liked: boolean; song: { id: string; audio: string; title: string } | null; views: number | null; likes: number | null };
export const LOOKS: Record<string, string> = { violet: "linear-gradient(150deg,#a855f7,#5b21b6 55%,#1e1038)", sunset: "linear-gradient(150deg,#fb923c,#db2777 55%,#4c0519)", ocean: "linear-gradient(150deg,#22d3ee,#2563eb 55%,#172554)", forest: "linear-gradient(150deg,#4ade80,#047857 55%,#022c22)", gold: "linear-gradient(150deg,#fde047,#d97706 55%,#451a03)", night: "linear-gradient(150deg,#64748b,#1e293b 50%,#020617)" };
type State = { rings: Ring[]; ready: boolean; open: string; adding: boolean; asMusi: boolean; load: () => Promise<void> };
// Shared by the row at the top, profiles and the viewer, so a ring fades everywhere once it's been watched.
export const useStories = create<State>()((set) => ({ rings: [], ready: false, open: "", adding: false, asMusi: false, load: async () => { const { data } = await call<Ring[]>("story_tray"); if (data) set({ rings: data, ready: true }); } }));
export const left = (ends: string) => { const m = Math.max(1, Math.round((+new Date(ends) - Date.now()) / 60000)); return m < 60 ? `${m} min left` : `${Math.round(m / 60)}h left`; };
