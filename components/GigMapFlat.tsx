"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type * as L from "leaflet";
import { db } from "@/lib/supabase";
import { find, savedSpot, saveSpot, searchPlace, type Spot } from "@/lib/where";

import type { Pin } from "./GigMap";
// Real street map (OpenStreetMap data, CARTO tiles) with a "find me" button.
type Near = { member: string; lat: number; lng: number; profiles: { name: string; tags: string[] } | null };
// The plain map, for computers that can’t draw in 3D and for anyone who prefers it.
export default function GigMapFlat({ pins, center, zoom, onSpot, to3d }: { pins: Pin[]; center: [number, number]; zoom: number; onSpot?: (s: Spot) => void; to3d?: () => void }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<L.Map>(), lib = useRef<typeof L>(), layer = useRef<L.LayerGroup>(), me = useRef<L.CircleMarker>();
  const [ready, setReady] = useState(false), [note, setNote] = useState(""), [spot, setSpot] = useState<Spot | null>(null), [picking, setPicking] = useState(false), [town, setTown] = useState(""), [near, setNear] = useState<Near[]>([]), [mine, setMine] = useState(""), [until, setUntil] = useState(""), [hours, setHours] = useState(4), people = useRef<L.LayerGroup>(), picker = useRef(false);
  useEffect(() => {
    let gone = false;
    import("leaflet").then((l) => {
      if (gone || !box.current) return;
      lib.current = l; map.current = l.map(box.current, { worldCopyJump: true }).setView(center, zoom);
      l.tileLayer("https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5xp3_1_e121b1b150b5d0c9b3ed73e1", { maxZoom: 20, attribution: "© OpenStreetMap © CARTO" }).addTo(map.current);
      layer.current = l.layerGroup().addTo(map.current); people.current = l.layerGroup().addTo(map.current);
      map.current.on("click", (e) => { if (picker.current) choose([e.latlng.lat, e.latlng.lng], false); }); setReady(true);
    });
    return () => { gone = true; map.current?.remove(); };
  // The map is created once; later moves happen below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { map.current?.flyTo(center, zoom); }, [center[0], center[1], zoom]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const l = lib.current; if (!ready || !l) return;
    layer.current!.clearLayers();
    pins.forEach((p, i) => {
      const text = document.createElement("div"); const name = document.createElement("b"); name.textContent = p.title; text.append(name, document.createElement("br"), p.label);
      const icon = l.divIcon({ className: "", iconSize: [34, 44], iconAnchor: [17, 43], popupAnchor: [0, -38], html: '<svg width="34" height="44"><path d="M17 43C10 32 2 26 2 16a15 15 0 0 1 30 0c0 10-8 16-15 27z" fill="#9333ea" stroke="#fff" stroke-width="2"/><circle cx="17" cy="16" r="5" fill="#fff"/></svg>' });
      // Gigs in the same town are spread a little so each pin can be tapped.
      l.marker([p.at[0] + (i % 5) * 0.002, p.at[1] + (i % 3) * 0.003], { icon, title: p.title }).bindPopup(text).addTo(layer.current!);
    });
  }, [pins, ready]);
  useEffect(() => { picker.current = picking; }, [picking]);
  const choose = (at: Spot, fly = true) => {
    const l = lib.current, m = map.current; if (!l || !m) return;
    me.current?.remove(); me.current = l.circleMarker(at, { radius: 9, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }).addTo(m).bindPopup("You are here");
    if (fly) m.flyTo(at, 12); saveSpot(at); setSpot(at); setPicking(false); setNote(""); onSpot?.(at);
  };
  useEffect(() => { const s = ready && savedSpot(); if (s) choose(s, false); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const locate = async () => { setNote("Finding you…"); try { choose(await find()); } catch { setPicking(true); setNote("Musi can’t find you automatically. Type your town, or tap your spot on the map."); } };
  const loadPeople = useCallback(async () => {
    if (!db) return; const uid = (await db.auth.getSession()).data.session?.user.id ?? ""; if (!uid) return; setMine(uid);
    const { data } = await db.from("locations").select("member,lat,lng,until,profiles(name,tags)").gt("until", new Date().toISOString()).limit(300); if (!data) return;
    setNear(data as unknown as Near[]); setUntil(data.find((x) => x.member === uid)?.until ?? "");
  }, []);
  useEffect(() => { loadPeople(); const t = setInterval(() => { if (!document.hidden) loadPeople(); }, 60000); return () => clearInterval(t); }, [loadPeople]);
  useEffect(() => {
    const l = lib.current; if (!ready || !l) return; people.current!.clearLayers();
    // Everyone in the same area shares one marker, because positions are only approximate.
    const spots = new Map<string, Near[]>(); near.filter((n) => n.member !== mine).forEach((n) => { const k = `${n.lat},${n.lng}`; spots.set(k, [...(spots.get(k) ?? []), n]); });
    spots.forEach((list) => {
      const box = document.createElement("div"), h = document.createElement("b"); h.textContent = "Musicians around here"; box.append(h);
      list.slice(0, 12).forEach((n) => { const a = document.createElement("a"); a.href = `/user?id=${n.member}`; a.style.display = "block"; a.textContent = `${n.profiles?.name ?? "Member"}${n.profiles?.tags?.length ? ` · ${n.profiles.tags.join(", ")}` : ""}`; box.append(a); });
      const icon = l.divIcon({ className: "", iconSize: [38, 38], html: `<div style="width:38px;height:38px;border-radius:50%;background:#0d9488;border:3px solid #fff;color:#fff;font:700 15px system-ui;display:grid;place-items:center">${list.length > 1 ? list.length : "♪"}</div>` });
      l.marker([Number(list[0].lat), Number(list[0].lng)], { icon, title: `${list.length} ${list.length === 1 ? "musician" : "musicians"} around here` }).bindPopup(box).addTo(people.current!);
    });
  }, [near, ready, mine]);
  const share = async () => { if (!spot) return locate(); const { error } = await db!.rpc("share_location", { at_lat: spot[0], at_lng: spot[1], hours }); setNote(error ? error.message : ""); loadPeople(); };
  const stop = async () => { const { error } = await db!.from("locations").delete().eq("member", mine); setNote(error ? error.message : ""); loadPeople(); };
  return (<div className="space-y-3">
    <div className="relative isolate overflow-hidden rounded-2xl border border-purple/50">
      <div ref={box} className="h-[420px] w-full text-black" />
      <button onClick={locate} disabled={!ready} className="absolute bottom-6 right-3 z-[1000] rounded-full bg-white px-4 py-2 font-semibold text-blue-700 shadow-lg">◎ My location</button>{to3d && <button onClick={to3d} className="absolute bottom-6 left-3 z-[1000] rounded-full bg-purple px-4 py-2 font-semibold shadow-lg">3D map</button>}
      {(note || picking) && <div className="absolute left-3 right-3 top-3 z-[1000] ml-10 max-w-md space-y-2 rounded-xl bg-black/85 p-3"><p role="status">{note}</p>
        {picking && <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!town.trim()) return; setNote("Looking…"); try { choose(await searchPlace(town)); } catch (x) { setNote(x instanceof TypeError || (x as Error).name === "TimeoutError" ? "The place search isn’t reachable. Tap the map instead." : (x as Error).message); } }}><input aria-label="Your town" placeholder="Town or postcode" value={town} onChange={(e) => setTown(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-line px-3" /><button className="rounded-lg bg-purple px-4 font-semibold">Find</button></form>}</div>}
    </div>
    {mine && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#15111e] p-4">
      <div className="mr-auto min-w-52 flex-1"><p className="font-semibold">{until ? `You’re on the map until ${new Date(until).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Meet musicians near you"}</p><p className="text-xs text-slate-400">Other members see your name and rough area, to about 5 km. Never your exact spot.</p></div>
      {until ? <><button className="chip" onClick={share}>Update area</button><button className="chip !bg-red-600" onClick={stop}>Stop sharing</button></> : <><select aria-label="Share for" value={hours} onChange={(e) => setHours(+e.target.value)} className="rounded-xl bg-line px-3"><option value={1}>1 hour</option><option value={4}>4 hours</option><option value={24}>24 hours</option></select><button className="chip !bg-purple !px-5" onClick={share}>{spot ? "Share my area" : "Find me first"}</button></>}</div>}
  </div>
  );
}
