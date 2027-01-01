"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/premium";
import { Bookmark, Check, Filter, Map as MapIcon, Share2 } from "lucide-react";
import { DateBox } from "@/components/home/GigCard";
import GigMap from "@/components/GigMap";
import { find, savedSpot, saveSpot } from "@/lib/where";
import { db } from "@/lib/supabase";
import { squareImage } from "@/lib/image";
import { PLACES, UK } from "@/lib/places";

type Gig = { id: string; author?: string; title: string; venue: string; address?: string; town: string; starts_at: string; type?: string; price: string; link: string; description?: string; poster?: string; artist?: string; example?: boolean; vip?: string; status?: string };
const money = (v = "", c = "£") => { const t = v.trim(); if (/^(free|0)$/i.test(t)) return "Free"; return /^\d+(\.\d{1,2})?$/.test(t) ? `${c}${Number(t).toFixed(2)}` : t; };
const types = ["All", "Concerts", "Festivals", "Local Gigs", "Online Events"];
const local = (): Gig[] => { try { return JSON.parse(localStorage.getItem("musi-gigs") || "[]"); } catch { return []; } };
const box = "rounded-3xl border border-white/[.07] bg-[#130c20]", field = "w-full rounded-lg border border-white/10 bg-[#241f2a] px-3 py-2";
const cost = (p: string) => parseFloat(p.replace(/[^0-9.]/g, "")) || 0;
const km = (a: [number, number], b: [number, number]) => 111 * Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180));
const place = (g: Gig) => PLACES[g.town.trim().toLowerCase()];

export default function Gigs() {
  const [gigs, setGigs] = useState<Gig[]>([]), [, setLoaded] = useState(false), [me, setMe] = useState(""), [note, setNote] = useState(""), [adding, setAdding] = useState(false), [favs, setFavs] = useState<string[]>([]);
  const [region, setRegion] = useState("Global"), [here, setHere] = useState<[number, number]>();
  const [type, setType] = useState("All"), [where, setWhere] = useState(""), [days, setDays] = useState(0), [max, setMax] = useState(200);
  const [radius, setRadius] = useState(80), [crowd, setCrowd] = useState<Record<string, { n: number; me: boolean; mates: string[] }>>({}), [pick, setPick] = useState(""), [map, setMap] = useState(false), [filter, setFilter] = useState(false), [only, setOnly] = useState(false);
  const count = useCallback(async (ids: string[]) => { if (!db || !ids.length) return; const { data } = await db.rpc("gig_crowd", { gigs_: ids }); if (data) setCrowd((c) => ({ ...c, ...(data as typeof c) })); }, []);
  const go = async (id: string, on: boolean) => { const { error } = await db!.rpc("gig_go", { g: id, on_: on }); setNote(error ? error.message : on ? "You’re going! We’ll remind you on the day." : ""); count([id]); };
  const send = async (g: Gig) => { const url = `https://rileydeanwatts04-alt.github.io/MUSI/app/gigs/?id=${g.id}`, text = `${g.title} at ${g.venue}, ${g.town}, ${new Date(g.starts_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`; try { if (navigator.share) return await navigator.share({ title: g.title, text, url }); await navigator.clipboard.writeText(`${text} ${url}`); setNote("Link copied."); } catch (e) { if ((e as Error).name !== "AbortError") setNote("Couldn’t share that."); } };
  const load = useCallback(async () => {
    if (!db) { setGigs(local()); setLoaded(true); return; }
    const { data, error } = await db.from("gigs").select().gte("starts_at", new Date(Date.now() - 144e5).toISOString()).order("starts_at").limit(300);
    setGigs((data as Gig[]) ?? []); count(((data as Gig[]) ?? []).filter((g) => g.status === "approved").map((g) => g.id)); setLoaded(true); if (error) setNote(error.message); setMe((await db.auth.getSession()).data.session?.user.id ?? "");
  }, [count]);
  useEffect(() => { setPick(new URLSearchParams(location.search).get("id") ?? ""); setWhere(new URLSearchParams(location.search).get("find") ?? ""); load(); try { setFavs(JSON.parse(localStorage.getItem("musi-favs") || "[]")); } catch {} }, [load]);
  const all = gigs;
  const state = (g: Gig) => { const t = new Date(g.starts_at).getTime() - Date.now(); return t > 0 ? "Upcoming" : t > -144e5 ? "Live Now" : "Past"; };
  const shown = all.filter((g) => {
    const p = place(g), t = new Date(g.starts_at).getTime();
    return state(g) !== "Past" && (type === "All" || g.type === type) && `${g.title} ${g.artist ?? ""} ${g.venue} ${g.town} ${g.address ?? ""}`.toLowerCase().includes(where.toLowerCase()) && (!days || t < Date.now() + days * 864e5) && (max >= 200 || cost(g.price) <= max)
      && (region !== "UK" || UK.includes(g.town.trim().toLowerCase())) && (region !== "Nearby" || !here || (!!p && km(here, p) < radius));
  }).sort((a, b) => Number(b.id === pick) - Number(a.id === pick));
  const list_ = only ? shown.filter((g) => favs.includes(g.id)) : shown, gone = !!pick && !!me && !gigs.some((g) => g.id === pick);
  const nearby = async () => {
    setRegion("Nearby"); setNote("Finding gigs near you…");
    try { const at = await find(); setHere(at); saveSpot(at); setNote(""); } catch { const at = savedSpot(); if (at) { setHere(at); setNote(""); } else { setRegion("Global"); setNote("Press “My location” on the map and type your town. Then Nearby will work."); } }
  };
  // Counts a gig as seen once half of it has been on screen.
  const list = useRef<HTMLDivElement>(null), seen = useRef(new Set<string>()), key = shown.map((g) => g.id).join();
  useEffect(() => { if (!db) return; const o = new IntersectionObserver((all) => { const fresh = all.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.gig!).filter((x) => !seen.current.has(x)); fresh.forEach((x) => seen.current.add(x)); track("gig_view", fresh.slice(0, 50)); }, { threshold: 0.5 }); list.current?.querySelectorAll("[data-gig]").forEach((x) => o.observe(x)); return () => o.disconnect(); }, [key]);
  const fav = (id: string) => { if (!favs.includes(id)) track("gig_save", [id]); const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]; setFavs(next); try { localStorage.setItem("musi-favs", JSON.stringify(next)); } catch {} };
  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget), file = form.get("image") as File; form.delete("image");
    const f = Object.fromEntries(form) as unknown as Omit<Gig, "id"> & { currency?: string };
    f.price = money(f.price, f.currency); f.vip = money(f.vip, f.currency); delete f.currency;
    if (f.link && !f.link.startsWith("https://")) return setNote("Ticket links must start with https://");
    try {
      const gig = { ...f, starts_at: new Date(f.starts_at).toISOString(), poster: file?.size ? await squareImage(file, 400) : "" };
      if (db) { const { error } = await db.from("gigs").insert(gig); if (error) return setNote(error.message); }
      else localStorage.setItem("musi-gigs", JSON.stringify([...local(), { ...gig, id: crypto.randomUUID() }]));
      setAdding(false); setNote(db ? "Sent for approval. It appears once an admin approves it." : "Gig listed."); load();
    } catch { setNote("That gig couldn’t be saved. Try a smaller JPG or PNG."); }
  };
  const remove = async (id: string) => { if (!confirm("Delete this gig?")) return; if (db) await db.from("gigs").delete().eq("id", id); else localStorage.setItem("musi-gigs", JSON.stringify(local().filter((g) => g.id !== id))); load(); };
  const ticket = async (q: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await q; setNote(error ? error.message : "Done. Tickets appear under My Tickets."); };
  const pill = (on: boolean) => `chip ${on ? "!bg-purple" : ""}`;
  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
      <div className="flex items-center gap-2"><h1 className="mr-auto">Gigs</h1><button aria-pressed={map} aria-label={map ? "Hide the map" : "Show the map"} onClick={() => setMap(!map)} className="press grid h-11 w-11 place-items-center rounded-xl bg-white/10"><MapIcon size={21} /></button><Link href="/tickets" className="chip !px-4 !py-2.5">My tickets</Link><button onClick={() => setAdding(!adding)} className="press rounded-xl bg-purple px-5 py-2.5 font-semibold">List a gig</button></div>
      <p aria-live="polite" className="text-purple">{note}</p>
      {gone && <p role="status" className="text-slate-300">That gig has finished or been taken down. Here’s what else is on.</p>}
      {adding && <form onSubmit={add} className={`${box} grid gap-2 p-4 sm:grid-cols-2`}>
        {[["title", "Event name"], ["venue", "Venue"], ["town", "Town or city"], ["address", "Full address"], ["price", "Price: 12.50 or Free"], ["vip", "VIP price (optional)"], ["link", "Ticket link (https)"], ["artist", "Artist or performers"]].map(([n, l], i) => <input key={n} name={n} aria-label={l} placeholder={l} required={i < 3} maxLength={100} className={field} />)}
        <select name="currency" aria-label="Currency" className={field}><option>£</option><option>$</option><option>€</option></select>
        <input name="starts_at" aria-label="Date and time" type="datetime-local" required className={field} />
        <select name="type" aria-label="Event type" className={field}>{types.slice(1).map((t) => <option key={t}>{t}</option>)}</select>
        <textarea name="description" aria-label="Description" placeholder="Description" maxLength={1000} className={field} />
        <label>Poster<input name="image" type="file" accept="image/*" className={field} /></label>
        <button className="rounded-lg bg-purple py-2 font-bold sm:col-span-2">Publish gig</button></form>}
      <div className="flex flex-wrap items-center gap-2"><div role="group" aria-label="Show" className="snap !mx-0 !gap-2 !px-0">{([["Upcoming", () => { setRegion("Global"); setOnly(false); }, region === "Global" && !only], ["Nearby", () => { setOnly(false); nearby(); }, region === "Nearby" && !only], ["UK", () => { setRegion("UK"); setOnly(false); }, region === "UK" && !only], ["Saved", () => { setRegion("Global"); setOnly(true); }, only]] as const).map(([n, f, on]) => <button key={n} aria-pressed={on} onClick={f} className="chip !px-5 !py-2.5 font-semibold">{n}</button>)}</div><button aria-expanded={filter} onClick={() => setFilter(!filter)} className="chip ml-auto !px-4 !py-2.5"><Filter size={16} />Filter</button></div>
      {filter && <div className="glass grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">Distance when “Nearby”<select value={radius} onChange={(e) => setRadius(+e.target.value)} className={field}>{[10, 25, 80, 160, 500].map((r) => <option key={r} value={r}>{r} km</option>)}</select></label>
            <p>Type of event</p><div className="flex flex-wrap gap-2">{types.map((t) => <button key={t} aria-pressed={type === t} className={pill(type === t)} onClick={() => setType(t)}>{t}</button>)}</div>
            <label className="block">Location<input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Enter a location…" className={field} /></label>
            <label className="block">Date<select value={days} onChange={(e) => setDays(+e.target.value)} className={field}><option value={0}>Any date</option><option value={1}>Next 24 hours</option><option value={7}>This week</option><option value={30}>This month</option></select></label>
            <label className="block">Price up to {max >= 200 ? "£200+" : `£${max}`}<input type="range" min={0} max={200} step={5} value={max} onChange={(e) => setMax(+e.target.value)} className="w-full" /></label>
</div>}
      {map &&<GigMap onSpot={setHere} center={region === "Nearby" && here ? here : region === "UK" ? [54, -3] : [30, 0]} zoom={region === "Nearby" && here ? 10 : region === "UK" ? 5 : 2}
            pins={shown.flatMap((g) => { const p = place(g); return p ? [{ at: p, title: g.title, label: `${g.venue}, ${g.town} · ${new Date(g.starts_at).toLocaleDateString()} ${money(g.price)}` }] : []; })} />}
      <p role="status" className="text-sm text-slate-400">{list_.length} {list_.length === 1 ? "gig" : "gigs"}{region === "Nearby" ? " near you" : only ? " saved" : " coming up"}</p>
      <div ref={list} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {!list_.length && <div className={`${box} space-y-2 p-5 text-center md:col-span-2 xl:col-span-3`}><p className="text-lg font-bold">{only ? "No saved gigs yet" : "No gigs here yet"}</p><p>{only ? "Tap the bookmark on a gig to keep it here." : "Be the first to list one, or look for bigger shows on Ticketmaster."}</p><a href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer" className="chip mx-auto w-fit">Ticketmaster</a></div>}
        {list_.map((g) => <article key={g.id} data-gig={g.id} className={`glass relative flex flex-col overflow-hidden ${g.id === pick ? "!border-purple" : ""}`}><div className="h-40 shrink-0 bg-cover bg-center" style={{ backgroundImage: `linear-gradient(#0000 45%,#120b1f),url("${g.poster || "/art/stage.jpg"}")` }} />
          {state(g) === "Live Now" && <span className="absolute left-3 top-3 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold">On now</span>}<button aria-label={`Save ${g.title}`} aria-pressed={favs.includes(g.id)} onClick={() => fav(g.id)} className="press absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-black/60"><Bookmark size={20} className={favs.includes(g.id) ? "fill-[rgb(var(--accent-ink))] text-purple" : ""} /></button>
          <div className="flex flex-1 flex-col gap-3 p-4"><div className="flex items-start gap-3"><DateBox at={g.starts_at} /><div className="min-w-0 flex-1 break-words"><h2 className="text-lg leading-tight">{g.title}</h2>{g.artist && <p className="text-purple">{g.artist}</p>}<p className="text-sm text-slate-400">{g.venue}, {g.address && `${g.address}, `}{g.town}</p><p className="text-sm text-slate-400">{new Date(g.starts_at).toLocaleString("en-GB", { weekday: "long", hour: "2-digit", minute: "2-digit" })}</p>{g.price && <p className="text-sm font-semibold text-amber-300">{money(g.price) === "Free" ? "Free" : `From ${money(g.price)}`}{g.vip && `, VIP ${money(g.vip)}`}</p>}</div></div>
            {g.description && <p className="line-clamp-4 break-words text-sm text-slate-300">{g.description}</p>}{!!crowd[g.id]?.n && <p className="text-sm text-slate-300">{crowd[g.id].n} going{!!crowd[g.id].mates.length && `, including ${crowd[g.id].mates.join(", ")}`}</p>}{g.status && g.status !== "approved" && <span className="w-fit rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold">{g.status === "pending" ? "Waiting for approval" : "Not approved"}</span>}
            <div className="mt-auto flex flex-wrap items-center gap-2">
            {db && !!me && g.status === "approved" && <button aria-pressed={!!crowd[g.id]?.me} className={`chip !px-4 !py-2 ${crowd[g.id]?.me ? "ring-2 ring-purple" : ""}`} onClick={() => go(g.id, !crowd[g.id]?.me)}>{crowd[g.id]?.me ? <><Check size={16} />Going</> : "I’m going"}</button>}
            {g.status === "approved" && <button aria-label={`Share ${g.title}`} className="chip !px-4 !py-2" onClick={() => send(g)}><Share2 size={16} />Share</button>}
            {db && !g.example && g.status === "approved" && g.price.toLowerCase() === "free" && <button className="chip !bg-purple" onClick={() => ticket(db!.rpc("claim_ticket", { g: g.id }))}>Get free ticket</button>}
            {db && g.status === "approved" && g.author === me && <button className="chip" onClick={() => { const guest = prompt("Guest’s Musi account email"); if (guest) ticket(db!.rpc("issue_ticket", { g: g.id, guest })); }}>Give a ticket</button>}
            {g.link.startsWith("https://") && <a href={g.link} onClick={() => track("gig_ticket", [g.id])} target="_blank" rel="noopener noreferrer" className="press rounded-xl bg-purple px-4 py-2 font-semibold text-white">Get tickets</a>}
            {!g.example && (!db || g.author === me) && <button onClick={() => remove(g.id)} className="text-red-400">Delete</button>}</div></div></article>)}
      </div>
      <p className="text-center text-slate-400">Looking for bigger shows? <a href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer" className="text-purple underline">Search Ticketmaster</a></p>
    </main>
  );
}
