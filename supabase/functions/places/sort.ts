// Turns OpenStreetMap's notes about a place into what Musi shows. Nothing is guessed: if OpenStreetMap doesn't say it, it's left out.
export type Place = { i: string; n: string; k: string; t: string; at: [number, number]; ad?: string; town?: string; ph?: string; web?: string; hrs?: string; img?: string; wd?: string; ig?: string; fb?: string; food?: string; wc?: string; live?: 1; cap?: string; seen?: string };
type El = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
export const SETS = { music: 10, food: 13 } as const;
export type SetName = keyof typeof SETS;
// The corners of one square of the map: south, west, north, east.
export function box(z: number, x: number, y: number): [number, number, number, number] { const n = 2 ** z, lat = (v: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * v) / n))) * 180) / Math.PI, lon = (v: number) => (v / n) * 360 - 180, r = (v: number) => Math.round(v * 1e5) / 1e5; return [r(lat(y + 1)), r(lon(x)), r(lat(y)), r(lon(x + 1))]; }
export function ask(set: SetName, x: number, y: number) {
  const b = `(${box(SETS[set], x, y).join(",")})`;
  if (set === "food") return `[out:json][timeout:25];nwr["amenity"~"^(restaurant|cafe|bar|pub)$"]["name"]${b};out center tags 3000;`;
  return `[out:json][timeout:25];(nwr["amenity"~"^(music_venue|concert_hall|nightclub|theatre|studio|arts_centre|events_venue|community_centre|social_centre|cinema|music_school|rehearsal_studio|music_rehearsal_place)$"]["name"]${b};nwr["shop"~"^(musical_instrument|music)$"]["name"]${b};nwr["live_music"]["live_music"!="no"]["name"]${b};nwr["leisure"="stadium"]["name"~"[Aa]rena"]${b};);out center tags 3000;`;
}
// Which kind of place it is, and the words for it.
export function kind(t: Record<string, string>): [string, string] | null {
  const a = t.amenity ?? "", live = !!t.live_music && t.live_music !== "no", st = (t.studio ?? "").toLowerCase();
  if (a === "concert_hall" || t["theatre:type"] === "concert_hall") return ["hall", "Concert hall"]; if (t.leisure === "stadium") return ["hall", "Arena"];
  if (a === "music_venue") return ["venue", "Music venue"]; if (a === "rehearsal_studio" || a === "music_rehearsal_place" || /rehears/.test(st)) return ["rehearse", "Rehearsal space"];
  if (a === "studio") return /tele|tv|radio|video|film|photo|dance|yoga|art|pottery|tattoo/.test(st) ? null : /audio|music|record/.test(st) ? ["studio", "Recording studio"] : ["studio", "Studio"];
  if (t.shop === "musical_instrument") return ["shop", "Musical instrument shop"]; if (t.shop === "music") return ["shop", "Record shop"]; if (a === "theatre") return ["theatre", "Theatre"];
  if (live) return ["venue", `${({ pub: "Pub", bar: "Bar", nightclub: "Nightclub", cafe: "Cafe", restaurant: "Restaurant" } as Record<string, string>)[a] ?? "Place"} with live music`];
  return ({ nightclub: ["night", "Nightclub"], arts_centre: ["arts", "Arts centre"], events_venue: ["show", "Events venue"], community_centre: ["community", "Community centre"], social_centre: ["community", "Social centre"], cinema: ["show", "Cinema"], music_school: ["school", "Music school"], restaurant: ["restaurant", "Restaurant"], cafe: ["cafe", "Cafe"], bar: ["bar", "Bar"], pub: ["bar", "Pub"] } as Record<string, [string, string]>)[a] ?? null;
}
const cut = (s: string | undefined, n: number) => { const v = (s ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim(); return v ? v.slice(0, n) : undefined; };
// Only ordinary web addresses are kept, so a bad edit can't put anything else behind a button.
const link = (s?: string) => { const v = (s ?? "").split(";")[0].trim(); if (!v) return; try { const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && !u.username ? u.href.slice(0, 300) : undefined; } catch { return; } };
const social = (s: string | undefined, host: string) => { const v = (s ?? "").split(";")[0].trim(); if (!v) return; if (/^@?[\w.]{1,40}$/.test(v)) return `https://www.${host}/${v.replace(/^@/, "")}`; const l = link(v); return l && new URL(l).hostname.replace(/^(www|m|en-gb)\./, "") === host ? l : undefined; };
export function tidy(els: El[]): Place[] {
  const seen = new Set<string>(), out: Place[] = [];
  for (const e of els) {
    const t = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon, n = cut(t.name, 100), k = kind(t); if (!n || !k || lat === undefined || lon === undefined) continue;
    // Gone for good, or not somewhere the public can go.
    if (/^(yes|permanent)$/.test(t.disused ?? "") || t["disused:amenity"] || t.access === "private" || t.end_date || /^(closed|off)$/i.test(t.opening_hours ?? "")) continue;
    const key = `${n.toLowerCase()} ${lat.toFixed(3)} ${lon.toFixed(3)}`; if (seen.has(key)) continue; seen.add(key); // The same place drawn twice, as a dot and as a building.
    const street = [t["addr:housenumber"] ?? t["addr:housename"], t["addr:street"] ?? t["addr:place"]].filter(Boolean).join(" "), town = cut(t["addr:city"] ?? t["addr:town"] ?? t["addr:village"], 60), img = t.wikimedia_commons?.startsWith("File:") ? t.wikimedia_commons : /^https?:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(t.image ?? "") ? decodeURIComponent(t.image.split("/wiki/")[1]) : undefined;
    const p: Place = { i: e.type[0] + e.id, n, k: k[0], t: k[1], at: [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6], ad: cut([t["addr:full"] || street, t["addr:full"] ? "" : town, t["addr:full"] ? "" : t["addr:postcode"]].filter(Boolean).join(", "), 160), town, ph: cut((t.phone ?? t["contact:phone"])?.split(";")[0], 30), web: link(t.website ?? t["contact:website"] ?? t.url), hrs: cut(t.opening_hours, 250), img: cut(img?.replace(/_/g, " "), 200), wd: /^Q\d{1,12}$/.test(t.wikidata ?? "") ? t.wikidata : undefined, ig: social(t["contact:instagram"] ?? t.instagram, "instagram.com"), fb: social(t["contact:facebook"] ?? t.facebook, "facebook.com"), food: cut(t.cuisine?.replace(/_/g, " ").replace(/;/g, ", "), 80), wc: /^(yes|limited|no)$/.test(t.wheelchair ?? "") ? t.wheelchair : undefined, live: t.live_music && t.live_music !== "no" ? 1 : undefined, cap: /^\d{2,6}$/.test(t.capacity ?? "") ? t.capacity : undefined, seen: /^\d{4}-\d\d/.test(t.check_date ?? "") ? t.check_date.slice(0, 10) : undefined };
    out.push(Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)) as Place);
  }
  return out;
}
