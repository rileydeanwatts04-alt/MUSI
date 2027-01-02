import { create } from "zustand";
import { songUrl } from "./audio";
import { track } from "./premium";
import { songName, type Song } from "./explore";
// One player for every song on Musi. It keeps going while you move between pages.
export type Track = { id: string; title: string; by: string; byId: string; audio: string };
export type Station = { name: string; more: () => Promise<Track[]> };
type State = { station: Station | null; list: Track[]; at: number; on: boolean; busy: boolean; time: number; length: number; open: boolean; bad: string; mix: boolean; again: "" | "all" | "one"; shuffle: () => void; repeat: () => void; play: (list: Track[], at?: number, station?: Station) => void; toggle: () => void; step: (n: number) => void; seek: (s: number) => void; add: (t: Track) => void; drop: (i: number) => void; close: () => void };
let el: HTMLAudioElement | null = null, heard = "";
export const usePlayer = create<State>()((set, get) => {
  const load = (i: number) => {
    const t = get().list[i], st = get().station; if (!t) return;
    // A station tops itself up before it runs out. Songs already in the queue aren't added twice in a row.
    if (st && i >= get().list.length - 2) st.more().then((l) => { const s = get(); if (s.station !== st) return; const last = s.list.slice(-12).map((x) => x.id), fresh = l.filter((x) => !last.includes(x.id)); set({ list: [...s.list, ...(fresh.length ? fresh : l)] }); }); if (!el) wire(); heard = ""; set({ at: i, time: 0, length: 0, busy: true, bad: "" }); el!.src = songUrl(t.audio); el!.play().catch((e: Error) => { if (e.name !== "AbortError") set({ on: false, busy: false }); });
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.by, album: "Musi" }); } catch {}
  };
  const wire = () => {
    el = new Audio(); el.preload = "auto"; el.dataset.musi = "1"; document.body.append(el); el.hidden = true;
    el.onplay = () => { document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((m) => { if (m !== el && !m.srcObject && !m.muted) m.pause(); }); set({ on: true }); }; el.onpause = () => set({ on: false }); el.onwaiting = () => set({ busy: true }); el.onplaying = () => set({ busy: false });
    el.ondurationchange = () => set({ length: Number.isFinite(el!.duration) ? el!.duration : 0 });
    el.ontimeupdate = () => { const s = get(), t = s.list[s.at]; set({ time: el!.currentTime }); if (t && heard !== t.id && el!.currentTime > 5) { heard = t.id; track("play", [t.id]); } };
    el.onended = () => { const s = get(); if (s.again === "one") { el!.currentTime = 0; el!.play(); return; } if (s.again === "all" && s.at >= s.list.length - 1) return load(0); if (get().at < get().list.length - 1) load(get().at + 1); else set({ on: false, time: 0 }); };
    el.onerror = () => { if (get().list.length) set({ on: false, busy: false, bad: "That song won’t play. It may have been taken down." }); };
    // Anything else that starts making sound, like a video, a live or a karaoke track, takes over.
    document.addEventListener("play", (e) => { const m = e.target as HTMLMediaElement; if (m !== el && m instanceof HTMLMediaElement && !m.muted && !m.srcObject) el!.pause(); }, true);
    const m = navigator.mediaSession; if (m) try { m.setActionHandler("play", () => el!.play()); m.setActionHandler("pause", () => el!.pause()); m.setActionHandler("nexttrack", () => get().step(1)); m.setActionHandler("previoustrack", () => get().step(-1)); m.setActionHandler("seekto", (d) => get().seek(d.seekTime ?? 0)); } catch {}
  };
  return {
    station: null, list: [], at: 0, on: false, busy: false, time: 0, length: 0, open: false, bad: "", mix: false, again: "",
    // Shuffle mixes up what's still to come and leaves what you've heard alone.
    shuffle: () => { const s = get(), mix = !s.mix; if (mix) { const rest = s.list.slice(s.at + 1); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } set({ mix, list: [...s.list.slice(0, s.at + 1), ...rest] }); } else set({ mix }); },
    repeat: () => set((s) => ({ again: s.again === "" ? "all" : s.again === "all" ? "one" : "" })),
    play: (list, at = 0, station) => { const s = get(), now = s.list[s.at]; if (now && list[at]?.id === now.id && el?.src) { set({ list, at, station: station ?? null }); return s.toggle(); } set({ list, station: station ?? null }); load(at); },
    toggle: () => { if (!el) return; if (el.paused) el.play().catch(() => set({ on: false })); else el.pause(); },
    step: (n) => { const s = get(); if (n < 0 && s.time > 4) return s.seek(0); const i = s.at + n; if (i >= 0 && i < s.list.length) load(i); else if (n > 0 && s.again === "all") load(0); else if (n < 0) s.seek(0); },
    seek: (t) => { if (el) { el.currentTime = t; set({ time: t }); } },
    add: (t) => { const s = get(); if (!s.list.length) return s.play([t]); if (!s.list.some((x) => x.id === t.id)) set({ list: [...s.list, t] }); },
    drop: (i) => { const s = get(); if (i === s.at) return; set({ list: s.list.filter((_, n) => n !== i), at: i < s.at ? s.at - 1 : s.at }); },
    close: () => { el?.pause(); if (el) el.removeAttribute("src"); set({ station: null, list: [], at: 0, on: false, open: false, time: 0, length: 0, bad: "" }); },
  };
});
export const asTrack = (s: Song): Track => ({ id: s.id, title: songName(s), by: s.by?.name ?? "", byId: s.by?.id ?? "", audio: s.audio });
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
