import { create } from "zustand";
import { db } from "./supabase";
export type Ref = { kind: string; id: string; title?: string };
export type Pick = { id: string; member: string; kind: string; spotify_id: string; title: string; image: string; mine: boolean; profiles?: { name: string } | null };
export const NAMES: Record<string, string> = { artist: "Artist", track: "Song", album: "Album", playlist: "Playlist" };
export const FIELDS = "id,member,kind,spotify_id,title,image,mine";
// Finds the first Spotify link in some text, in any of the ways Spotify writes them.
export function findSpotify(text: string): Ref | null {
  const m = text.match(/(?:https?:\/\/)?open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(artist|track|album|playlist)\/([A-Za-z0-9]{22})(?![A-Za-z0-9])/i) ?? text.match(/spotify:(artist|track|album|playlist):([A-Za-z0-9]{22})(?![A-Za-z0-9])/);
  return m && { kind: m[1].toLowerCase(), id: m[2] };
}
export const openUrl = (r: Ref) => `https://open.spotify.com/${r.kind}/${r.id}`;
export const embedUrl = (r: Ref) => `https://open.spotify.com/embed/${r.kind}/${r.id}?utm_source=generator&theme=0`;
// One player for the whole app, so music carries on while you look around. Spotify doesn't allow its music over other sound, so only one thing plays at a time.
export const useSpotify = create<{ now: Ref | null; play: (r: Ref) => void; stop: () => void }>((set) => ({
  now: null, stop: () => set({ now: null }),
  play: (now) => { document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((m) => { if (!m.srcObject && !m.muted) m.pause(); }); set({ now }); },
}));
export async function addSpotify(r: Ref) {
  const { data, error } = await db!.functions.invoke("spotify", { body: { kind: r.kind, id: r.id } });
  return error ? { error: "Couldn’t reach Musi. Check your internet and try again." } : (data as { error?: string; title?: string });
}
