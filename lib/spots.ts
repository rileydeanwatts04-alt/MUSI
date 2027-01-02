import { db } from "./supabase";
import type { Spot } from "./where";
// Real places come from OpenStreetMap through Musi's server, one square of the map at a time.
export type Place = { i: string; n: string; k: string; t: string; at: Spot; ad?: string; town?: string; ph?: string; web?: string; hrs?: string; img?: string; wd?: string; ig?: string; fb?: string; food?: string; wc?: string; live?: 1; cap?: string; seen?: string };
// Each kind of place: its picture, its colour, and what the filter calls it.
export const KINDS: Record<string, { icon: string; colour: string; name: string; group: string }> = {
  venue: { icon: "🎵", colour: "#9333ea", name: "Music venue", group: "music" }, hall: { icon: "🎤", colour: "#c026d3", name: "Concert venue", group: "music" },
  studio: { icon: "🎧", colour: "#2563eb", name: "Studio", group: "studios" }, rehearse: { icon: "🥁", colour: "#0284c7", name: "Rehearsal space", group: "studios" },
  shop: { icon: "🎸", colour: "#dc2626", name: "Music shop", group: "shops" }, school: { icon: "🎹", colour: "#0d9488", name: "Music school", group: "studios" },
  theatre: { icon: "🎭", colour: "#b91c5c", name: "Theatre", group: "shows" }, show: { icon: "🎬", colour: "#4f46e5", name: "Entertainment", group: "shows" },
  arts: { icon: "🎨", colour: "#db2777", name: "Arts space", group: "community" }, community: { icon: "🏠", colour: "#15803d", name: "Community centre", group: "community" },
  night: { icon: "🌙", colour: "#6d28d9", name: "Nightclub", group: "night" }, bar: { icon: "🍺", colour: "#b45309", name: "Bar or pub", group: "night" },
  restaurant: { icon: "🍽️", colour: "#c2410c", name: "Restaurant", group: "food" }, cafe: { icon: "☕", colour: "#854d0e", name: "Cafe", group: "cafe" },
};
export const FILTERS: [string, string][] = [["", "Everything"], ["music", "🎵 Music venues"], ["studios", "🎧 Studios"], ["shops", "🎸 Music shops"], ["shows", "🎭 Theatres and shows"], ["night", "🌙 Nightlife"], ["food", "🍽️ Restaurants"], ["cafe", "☕ Cafes"], ["community", "🎨 Arts and community"], ["gigs", "🎟️ Gigs on Musi"], ["people", "👋 Musicians"], ["saved", "🔖 Saved"]];
// Music places are rare, so they load in big squares from further out. Food and drink loads in small squares, close up.
export const SETS = { music: { z: 10, from: 9 }, food: { z: 13, from: 13 } } as const; export type SetName = keyof typeof SETS;
export const setsFor = (f: string): SetName[] => (["gigs", "people", "saved"].includes(f) ? (f === "gigs" ? ["music"] : []) : ["food", "cafe"].includes(f) ? ["food"] : !f || f === "night" ? ["music", "food"] : ["music"]);
const col = (lng: number, z: number) => ((lng + 180) / 360) * 2 ** z, row = (lat: number, z: number) => { const s = (Math.min(85, Math.max(-85, lat)) * Math.PI) / 180; return ((1 - Math.asinh(Math.tan(s)) / Math.PI) / 2) * 2 ** z; };
export const tileOf = (at: Spot, z: number) => `${Math.floor(col(at[1], z))}/${Math.floor(row(at[0], z))}`;
// The squares that cover what's on screen, nearest the middle first.
export function tilesIn(b: { n: number; s: number; w: number; e: number }, z: number) { const top = 2 ** z, x0 = Math.floor(col(b.w, z)), x1 = Math.floor(col(b.e, z)), y0 = Math.max(0, Math.floor(row(b.n, z))), y1 = Math.min(top - 1, Math.floor(row(b.s, z))), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, l: [number, number][] = []; if ((x1 - x0 + 1) * (y1 - y0 + 1) > 400) return []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) l.push([x, y]); return l.sort((p, q) => Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my)).map(([x, y]) => `${((x % top) + top) % top}/${y}`); }
export const got = new Map<string, Place[]>(), asking = new Map<string, Promise<boolean>>();
// Fetches squares four at a time and tells the map after each batch, so places appear as they arrive.
export async function load(set: SetName, tiles: string[], each: () => void, still: () => boolean): Promise<"" | "busy" | "down" | string> {
  const need = tiles.filter((t) => !got.has(`${set}/${t}`)), wait = need.filter((t) => asking.has(`${set}/${t}`)), ask = need.filter((t) => !asking.has(`${set}/${t}`)); let bad: string = "";
  const part = async (l: string[]) => { const { data, error } = await db!.functions.invoke("places", { body: { set, tiles: l } }); if (error || data?.error) { bad = data?.error ?? "down"; return false; } Object.entries((data.tiles ?? {}) as Record<string, Place[]>).forEach(([k, v]) => got.set(`${set}/${k}`, v)); if (data.missing?.length) bad = data.busy ? "busy" : "down"; return true; };
  for (let i = 0; i < ask.length && still(); i += 8) await Promise.all([ask.slice(i, i + 4), ask.slice(i + 4, i + 8)].filter((l) => l.length).map((l) => { const p = part(l).catch(() => { bad = "down"; return false; }).finally(() => l.forEach((t) => asking.delete(`${set}/${t}`))); l.forEach((t) => asking.set(`${set}/${t}`, p)); return p.then((x) => { each(); return x; }); }));
  await Promise.all(wait.map((t) => asking.get(`${set}/${t}`))); each(); return bad;
}
export const everywhere = () => { const m = new Map<string, Place>(); got.forEach((l) => l.forEach((p) => m.set(p.i, p))); return m; };
export const km = (a: Spot, b: Spot) => { const r = Math.PI / 180, h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
// Miles in Britain and America, kilometres everywhere else.
export const far = (d: number) => { const miles = typeof navigator !== "undefined" && /^(en-GB|en-US|en)$/i.test(navigator.language); if (miles) { const m = d * 0.6214; return m < 0.1 ? `${Math.round((d * 1093.6) / 10) * 10} yards` : `${m < 10 ? m.toFixed(1) : Math.round(m)} miles`; } return d < 1 ? `${Math.round(d * 100) * 10} m` : `${d < 10 ? d.toFixed(1) : Math.round(d)} km`; };
// Searching for streets, towns and businesses. Photon is a free search of OpenStreetMap. It's told roughly which part of the world is on screen, never where you are.
export type Hit = { id: string; name: string; sub: string; at: Spot; kind: string; box?: [number, number, number, number] };
type Ph = { properties: Record<string, string> & { osm_id: number; extent?: [number, number, number, number] }; geometry: { coordinates: [number, number] } };
const SHAPE: Record<string, string> = { pub: "bar", bar: "bar", restaurant: "restaurant", cafe: "cafe", nightclub: "night", theatre: "theatre", cinema: "show", arts_centre: "arts", community_centre: "community", music_venue: "venue", concert_hall: "hall", studio: "studio", events_venue: "show", musical_instrument: "shop", music: "shop", music_school: "school", stadium: "hall" };
export async function searchMap(q: string, near: Spot, signal: AbortSignal): Promise<Hit[]> {
  const r = await fetch(`https://photon.komoot.io/api/?${new URLSearchParams({ q, limit: "8", lang: "en", lat: near[0].toFixed(1), lon: near[1].toFixed(1) })}`, { signal }); if (!r.ok) throw new Error("busy"); const j = (await r.json()) as { features?: Ph[] };
  return (j.features ?? []).map(({ properties: p, geometry: g }) => { const street = [p.housenumber, p.street].filter(Boolean).join(" "), name = p.name || street || p.postcode || q, x = p.extent; return { id: `${(p.osm_type ?? "N").toLowerCase()}${p.osm_id}`, name, sub: Array.from(new Set([p.name ? street : "", p.district, p.city, p.county, p.country].filter((s) => s && s !== name))).slice(0, 3).join(", "), at: [g.coordinates[1], g.coordinates[0]] as Spot, kind: SHAPE[p.osm_value] ?? "", box: x && p.type !== "house" ? [x[0], x[3], x[2], x[1]] as [number, number, number, number] : undefined }; });
}
// A real photo from Wikimedia Commons, with the photographer's name, or nothing.
export type Photo = { src: string; by: string; licence: string; page: string };
const plain = (h: string) => new DOMParser().parseFromString(h, "text/html").body.textContent?.replace(/\s+/g, " ").trim().slice(0, 80) ?? "";
export async function photo(p: Place, signal: AbortSignal): Promise<Photo | null> {
  let file = p.img; if (!file && p.wd) { const r = await fetch(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbgetclaims", entity: p.wd, property: "P18", format: "json", origin: "*" })}`, { signal }), v = (await r.json())?.claims?.P18?.[0]?.mainsnak?.datavalue?.value; if (typeof v === "string") file = `File:${v}`; } if (!file) return null;
  const r = await fetch(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: "query", titles: file, prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "800", iiextmetadatafilter: "Artist|LicenseShortName", format: "json", origin: "*" })}`, { signal }), i = (Object.values((await r.json())?.query?.pages ?? {})[0] as { imageinfo?: { thumburl: string; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[] })?.imageinfo?.[0];
  return i && /^https:\/\/upload\.wikimedia\.org\//.test(i.thumburl) ? { src: i.thumburl, by: plain(i.extmetadata?.Artist?.value ?? "") || "Unknown photographer", licence: plain(i.extmetadata?.LicenseShortName?.value ?? ""), page: i.descriptionurl } : null;
}
// Opening hours, worked out from the place's own times. Anything written in a way we can't be sure of (seasons, "by appointment") is shown exactly as written instead.
export type Hours = { open: boolean | null; next: string; week: [string, string][] };
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export function parseHours(text: string): [number, number][][] | null {
  const week: [number, number][][] = [[], [], [], [], [], [], []]; if (text.trim() === "24/7") return week.map(() => [[0, 1440]]); let any = false;
  // A comma before a day name starts a new rule too, as in "Mo 09:00-12:00, Tu 10:00-14:00".
  for (const raw of text.replace(/(\d\d:\d\d)\s*,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\b)/g, "$1;").split(";")) {
    let r = raw.trim(); if (!r || /^(PH|SH)(,(PH|SH))*\b(?!,)/.test(r)) continue; r = r.replace(/,\s*(PH|SH)\b/g, "").replace(/\b(PH|SH)\s*,/g, "");
    const m = /^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*-\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))?(?:\s*,\s*)?)*)\s*:?\s*(off|closed|24\/7|\d{1,2}:\d\d\s*-\s*\d{1,2}:\d\d(?:\s*,\s*\d{1,2}:\d\d\s*-\s*\d{1,2}:\d\d)*)$/i.exec(r); if (!m) return null;
    const on = new Set<number>(); for (const d of m[1].split(",").map((x) => x.trim()).filter(Boolean)) { const [a, b] = d.split("-").map((x) => DAYS.indexOf(x.trim())); for (let i = a, n = 0; n < 7; n++, i = (i + 1) % 7) { on.add(i); if (i === (b ?? a)) break; } } if (!on.size) DAYS.forEach((_, i) => on.add(i));
    const t: [number, number][] = /^(off|closed)$/i.test(m[2]) ? [] : m[2] === "24/7" ? [[0, 1440]] : m[2].split(",").map((x) => { const [a, b] = x.split("-").map((y) => { const [h, n] = y.trim().split(":").map(Number); return h * 60 + n; }); return [a, b <= a ? b + 1440 : b] as [number, number]; }); if (t.some(([a, b]) => a >= 1440 || b > 2880)) return null;
    on.forEach((d) => { week[d] = t; }); any = true;
  }
  return any ? week : null;
}
export function hours(text: string, at: Spot, now = new Date()): Hours | null {
  const w = parseHours(text); if (!w) return null; const day = (now.getDay() + 6) % 7, min = now.getHours() * 60 + now.getMinutes(), week = Array.from({ length: 7 }, (_, i): [string, string] => { const d = (day + i) % 7; return [i ? LONG[d] : "Today", w[d].length ? w[d].map(([a, b]) => (b - a >= 1440 ? "Open all day" : `${clock(a)} to ${clock(b)}`)).join(", ") : "Closed"]; });
  // Only says "open now" where your clock and theirs are about the same.
  if (Math.abs(at[1] / 15 + now.getTimezoneOffset() / 60) > 2.2) return { open: null, next: "", week };
  const all = [-1, 0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => w[(day + i + 7) % 7].map(([a, b]) => [a + i * 1440, b + i * 1440, i])).sort((a, b) => a[0] - b[0]), cur = all.find(([a, b]) => a <= min && min < b), then = all.find(([a]) => a > min); let end = cur?.[1] ?? 0; if (cur) for (const [a, b] of all) if (a <= end && b > end) end = b;
  return { open: !!cur, next: cur ? (end - min < 1440 ? `until ${clock(end)}` : "") : then ? `opens ${then[2] === 0 ? "" : then[2] === 1 ? "tomorrow " : `${LONG[(day + then[2]) % 7]} `}at ${clock(then[0])}` : "", week };
}
export const directions = (p: { n: string; at: Spot }) => { const to = p.at.join(","); return /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? `https://maps.apple.com/?${new URLSearchParams({ daddr: to, q: p.n })}` : `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: to })}`; };
export const shareLink = (p: Place) => `https://rileydeanwatts04-alt.github.io/MUSI/app/map/?place=${p.i}&at=${p.at.map((x) => x.toFixed(5)).join(",")}`;
