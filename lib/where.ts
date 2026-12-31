import { PLACES } from "./places";
export type Spot = [number, number];
// The last place this person chose, so the map works even where the computer can't find itself.
export const savedSpot = (): Spot | null => { try { const v = JSON.parse(localStorage.getItem("musi-spot") || "null"); return Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "number") ? (v as Spot) : null; } catch { return null; } };
export const saveSpot = (s: Spot) => { try { localStorage.setItem("musi-spot", JSON.stringify(s)); } catch {} };
export const find = () => new Promise<Spot>((ok, no) => { if (!navigator.geolocation) return no(new Error("none")); navigator.geolocation.getCurrentPosition(({ coords }) => ok([coords.latitude, coords.longitude]), no, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }); });
export async function searchPlace(q: string): Promise<Spot> {
  const known = PLACES[q.trim().toLowerCase()]; if (known) return known;
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q.trim())}`, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error("The place search is busy. Tap the map instead.");
  const [p] = await r.json(); if (!p) throw new Error("Couldn’t find that place. Try a nearby town, or tap the map."); return [Number(p.lat), Number(p.lon)];
}
