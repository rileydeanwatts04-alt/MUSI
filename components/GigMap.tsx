"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import "maplibre-gl/dist/maplibre-gl.css";
import type * as M from "maplibre-gl";
import { Box, Building2, Globe2, LocateFixed, Minus, Plus, RotateCw } from "lucide-react";
import { db } from "@/lib/supabase";
import { isStill } from "@/lib/access";
import { mapStyle } from "@/lib/map3d";
import { find, savedSpot, saveSpot, searchPlace, type Spot } from "@/lib/where";
import GigMapFlat from "./GigMapFlat";

export type Pin = { at: [number, number]; title: string; label: string; exact?: boolean };
type Near = { member: string; lat: number; lng: number; profiles: { name: string; tags: string[] } | null };
type Props = { pins: Pin[]; center: [number, number]; zoom: number; onSpot?: (s: Spot) => void };
const FLAT = "musi-map-flat", wantsFlat = () => { try { return localStorage.getItem(FLAT) === "1"; } catch { return false; } }, keep = (v: boolean) => { try { if (v) localStorage.setItem(FLAT, "1"); else localStorage.removeItem(FLAT); } catch {} };
const calm = isStill;
// The zoom numbers come from the flat map, which counts one higher. The closer you are, the more the map leans over.
const view = (at: Spot, zoom: number) => ({ center: [at[1], at[0]] as [number, number], zoom: zoom < 4 ? (innerWidth < 640 ? 1 : 1.75) : zoom - 1, pitch: zoom < 4 ? 0 : zoom < 8 ? 40 : 60, bearing: zoom < 8 ? 0 : -20 });
// A 3D globe you can fly into, down to the buildings. It moves to the flat map by itself if this computer can't draw it.
export default function GigMap(p: Props) { const [flat, setFlat] = useState(wantsFlat), [why, setWhy] = useState(""); return flat ? <><GigMapFlat {...p} to3d={() => { keep(false); setWhy(""); setFlat(false); }} />{why && <p role="status" className="text-slate-400">{why}</p>}</> : <Globe {...p} toFlat={(reason) => { if (!reason) keep(true); setWhy(reason ?? ""); setFlat(true); }} />; }
function Globe({ pins, center, zoom, onSpot, toFlat }: Props & { toFlat: (reason?: string) => void }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<M.Map>(), lib = useRef<typeof M>(), gigs = useRef<M.Marker[]>([]), folk = useRef<M.Marker[]>([]), me = useRef<M.Marker>(), slow = useRef(false), spin = useRef(0), first = useRef(true), picker = useRef(false), router = useRouter();
  const [ready, setReady] = useState(false), [note, setNote] = useState(""), [spot, setSpot] = useState<Spot | null>(null), [picking, setPicking] = useState(false), [town, setTown] = useState(""), [near, setNear] = useState<Near[]>([]), [mine, setMine] = useState(""), [until, setUntil] = useState(""), [hours, setHours] = useState(4), [turning, setTurning] = useState(false), [close, setClose] = useState(false);
  const fly = useCallback((v: M.FlyToOptions) => { const m = map.current; if (!m) return; cancelAnimationFrame(spin.current); setTurning(false); if (calm() || slow.current) m.jumpTo({ center: v.center, zoom: v.zoom, pitch: v.pitch, bearing: v.bearing }); else m.flyTo({ ...v, speed: 1.1, curve: 1.5, maxDuration: 5500 }); }, []);
  useEffect(() => {
    let gone = false, built: M.Map | undefined;
    import("maplibre-gl").then((l) => {
      if (gone || !box.current) return; lib.current = l;
      try { built = new l.Map({ container: box.current, style: mapStyle, ...view(center, zoom), pixelRatio: Math.min(devicePixelRatio, 1.5), canvasContextAttributes: { antialias: false }, fadeDuration: 0, maxPitch: 75, attributionControl: { compact: true } }); } catch { return toFlat("This computer can’t draw the 3D map, so here’s the flat one."); }
      const m = (map.current = built); let loaded = false; const late = setTimeout(() => { if (!loaded && !gone) toFlat("The 3D map is taking too long to load, so here’s the flat one."); }, 20000);
      m.on("load", () => { loaded = true; clearTimeout(late); if (!gone) setReady(true); });
      m.on("click", (e) => { if (picker.current) choose([e.lngLat.lat, e.lngLat.wrap().lng], false); }); m.on("zoomend", () => setClose(m.getZoom() > 13));
      // Times the first movement. If this computer struggles, flights become jumps and the picture gets simpler, so it never feels stuck.
      let last = 0, sum = 0, n = 0; m.on("movestart", () => { last = 0; }); m.on("render", () => { if (!m.isMoving() || slow.current) return; const t = performance.now(); if (last) { sum += t - last; n++; } last = t; if (n === 25) { if (sum / n > 140) { slow.current = true; m.setPixelRatio(1); m.stop(); } sum = n = 0; } });
    }).catch(() => { if (!gone) toFlat("The 3D map couldn’t load, so here’s the flat one."); });
    return () => { gone = true; cancelAnimationFrame(spin.current); built?.remove(); map.current = undefined; };
  // The map is created once; later moves happen below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!ready) return; if (first.current) { first.current = false; if (zoom < 4) return; } fly(view(center, zoom)); }, [center[0], center[1], zoom, ready, fly]); // eslint-disable-line react-hooks/exhaustive-deps
  const pin = (at: Spot, kind: string, inside: string, title: string, body: HTMLElement, go?: () => void) => { const l = lib.current!, el = document.createElement("button"), drop = document.createElement("span"), head = document.createElement("i"); el.className = `pin3 pin3-${kind}`; el.type = "button"; el.setAttribute("aria-label", title); head.textContent = inside; drop.append(head); el.append(drop); if (go) el.addEventListener("click", go); return new l.Marker({ element: el, anchor: "bottom" }).setLngLat([at[1], at[0]]).setPopup(new l.Popup({ offset: 74, closeButton: false, maxWidth: "260px", className: "pop3" }).setDOMContent(body)).addTo(map.current!); };
  useEffect(() => {
    if (!ready) return; gigs.current.forEach((x) => x.remove());
    gigs.current = pins.map((p, i) => {
      // Gigs in the same town are spread a little so each pin can be tapped.
      const at: Spot = p.exact ? p.at : [p.at[0] + (i % 5) * 0.002, p.at[1] + (i % 3) * 0.003], text = document.createElement("div"), name = document.createElement("b"), small = document.createElement("small"); name.textContent = p.title; small.textContent = p.exact ? "Live right now." : "Pin shows the town, not the exact door."; text.append(name, document.createElement("br"), p.label, document.createElement("br"), small);
      return pin(at, "gig", "♪", p.title, text, () => fly({ center: [at[1], at[0]], zoom: 15.4, pitch: 64, bearing: -28 }));
    });
  }, [pins, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { picker.current = picking; }, [picking]);
  const choose = (at: Spot, go = true) => { if (!map.current) return; const t = document.createElement("b"); t.textContent = "You are here"; me.current?.remove(); me.current = pin(at, "me", "", "You are here", t); if (go) fly({ center: [at[1], at[0]], zoom: 14.6, pitch: 62, bearing: -20 }); saveSpot(at); setSpot(at); setPicking(false); setNote(""); onSpot?.(at); };
  useEffect(() => { const s = ready && savedSpot(); if (s) choose(s, false); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const locate = async () => { setNote("Finding you…"); try { choose(await find()); } catch { setPicking(true); setNote("Musi can’t find you automatically. Type your town, or tap your spot on the map."); } };
  const loadPeople = useCallback(async () => {
    if (!db) return; const uid = (await db.auth.getSession()).data.session?.user.id ?? ""; if (!uid) return; setMine(uid);
    const { data } = await db.from("locations").select("member,lat,lng,until,profiles(name,tags)").gt("until", new Date().toISOString()).limit(300); if (!data) return;
    setNear(data as unknown as Near[]); setUntil(data.find((x) => x.member === uid)?.until ?? "");
  }, []);
  useEffect(() => { loadPeople(); const t = setInterval(() => { if (!document.hidden) loadPeople(); }, 60000); return () => clearInterval(t); }, [loadPeople]);
  useEffect(() => {
    if (!ready) return; folk.current.forEach((x) => x.remove());
    // Everyone in the same area shares one marker, because positions are only approximate.
    const spots = new Map<string, Near[]>(); near.filter((n) => n.member !== mine).forEach((n) => { const k = `${n.lat},${n.lng}`; spots.set(k, [...(spots.get(k) ?? []), n]); });
    folk.current = Array.from(spots.values()).map((list) => { const text = document.createElement("div"), h = document.createElement("b"); h.textContent = "Musicians around here"; text.append(h); list.slice(0, 12).forEach((n) => { const a = document.createElement("a"); a.href = `/user?id=${n.member}`; a.onclick = (e) => { e.preventDefault(); router.push(`/user?id=${n.member}`); }; a.textContent = `${n.profiles?.name ?? "Member"}${n.profiles?.tags?.length ? ` · ${n.profiles.tags.join(", ")}` : ""}`; text.append(a); }); return pin([Number(list[0].lat), Number(list[0].lng)], "folk", list.length > 1 ? String(list.length) : "♫", `${list.length} ${list.length === 1 ? "musician" : "musicians"} around here`, text); });
  }, [near, ready, mine]); // eslint-disable-line react-hooks/exhaustive-deps
  const share = async () => { if (!spot) return locate(); const { error } = await db!.rpc("share_location", { at_lat: spot[0], at_lng: spot[1], hours }); setNote(error ? error.message : ""); loadPeople(); };
  const stop = async () => { const { error } = await db!.from("locations").delete().eq("member", mine); setNote(error ? error.message : ""); loadPeople(); };
  // Circles slowly around whatever you're looking at, or turns the globe when you're far out.
  const turn = () => { const m = map.current; if (!m) return; cancelAnimationFrame(spin.current); if (turning) return setTurning(false); setTurning(true); let was = performance.now(); const step = (t: number) => { const d = Math.min(0.2, (t - was) / 1000); was = t; if (!document.hidden) { if (m.getZoom() < 4) { const c = m.getCenter(); m.jumpTo({ center: [c.lng - d * 9, c.lat] }); } else m.jumpTo({ bearing: m.getBearing() + d * 9 }); } spin.current = requestAnimationFrame(step); }; spin.current = requestAnimationFrame(step); };
  useEffect(() => { const b = box.current; if (!b) return; const stop = () => { cancelAnimationFrame(spin.current); setTurning(false); }; b.addEventListener("pointerdown", stop); b.addEventListener("wheel", stop, { passive: true }); return () => { b.removeEventListener("pointerdown", stop); b.removeEventListener("wheel", stop); }; }, []);
  const tool = "grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-[#140a2b]/90 text-white disabled:opacity-40";
  return (<div className="space-y-3">
    <div className="relative isolate overflow-hidden rounded-[24px] border border-purple/50 bg-[#05030d]"><div className="map3-stars" aria-hidden />
      <div ref={box} className="map3 !absolute inset-0" /><div className="h-[62vh] min-h-[420px] max-h-[680px]" />{!ready && <p role="status" className="absolute inset-0 grid place-items-center text-lg">Building your world…</p>}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-2"><button aria-label="Zoom in" disabled={!ready} className={tool} onClick={() => map.current!.zoomIn()}><Plus size={20} /></button><button aria-label="Zoom out" disabled={!ready} className={tool} onClick={() => map.current!.zoomOut()}><Minus size={20} /></button><button aria-label={turning ? "Stop turning" : "Turn the map"} aria-pressed={turning} disabled={!ready} className={`${tool} ${turning ? "!bg-purple" : ""}`} onClick={turn}><RotateCw size={19} /></button><button aria-label="See the whole world" disabled={!ready} className={tool} onClick={() => fly(view([25, 0], 2))}><Globe2 size={20} /></button><button aria-label="Fly down to the buildings" disabled={!ready || close} className={tool} onClick={() => { const c = map.current!.getCenter(), s = pins[0]?.at ?? spot; fly({ center: map.current!.getZoom() > 7 || !s ? c : [s[1], s[0]], zoom: 15.4, pitch: 64, bearing: -28 }); }}><Building2 size={19} /></button></div>
      <div className="absolute bottom-9 left-3 z-10 flex flex-wrap gap-2"><button onClick={locate} disabled={!ready} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold text-[#4c1d95] shadow-lg disabled:opacity-60"><LocateFixed size={17} />My location</button><button onClick={() => toFlat()} className="flex items-center gap-2 rounded-full border border-white/15 bg-[#140a2b]/90 px-4 py-2"><Box size={16} />Flat map</button></div>
      {(note || picking) && <div className="absolute left-3 right-16 top-3 z-10 max-w-md space-y-2 rounded-xl bg-black/85 p-3"><p role="status">{note}</p>
        {picking && <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!town.trim()) return; setNote("Looking…"); try { choose(await searchPlace(town)); } catch (x) { setNote(x instanceof TypeError || (x as Error).name === "TimeoutError" ? "The place search isn’t reachable. Tap the map instead." : (x as Error).message); } }}><input aria-label="Your town" placeholder="Town or postcode" value={town} onChange={(e) => setTown(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-line px-3" /><button className="rounded-lg bg-purple px-4 font-semibold">Find</button></form>}</div>}
    </div>
    {mine && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#15111e] p-4">
      <div className="mr-auto min-w-52 flex-1"><p className="font-semibold">{until ? `You’re on the map until ${new Date(until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Meet musicians near you"}</p><p className="text-xs text-slate-400">Other members see your name and rough area, to about 5 km. Never your exact spot.</p></div>
      {until ? <><button className="chip" onClick={share}>Update area</button><button className="chip !bg-red-600" onClick={stop}>Stop sharing</button></> : <><select aria-label="Share for" value={hours} onChange={(e) => setHours(+e.target.value)} className="rounded-xl bg-line px-3"><option value={1}>1 hour</option><option value={4}>4 hours</option><option value={24}>24 hours</option></select><button className="chip !bg-purple !px-5" onClick={share}>{spot ? "Share my area" : "Find me first"}</button></>}</div>}
  </div>
  );
}
