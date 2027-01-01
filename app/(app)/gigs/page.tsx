"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/premium";
import { Calendar, Check, Filter, Heart, MapPin, Share2, Ticket, Globe2, Map as MapIcon } from "lucide-react";
import GigMap from "@/components/GigMap";
import { find, savedSpot, saveSpot } from "@/lib/where";
import { db } from "@/lib/supabase";
import { squareImage } from "@/lib/image";
import { PLACES, UK } from "@/lib/places";

type Gig = { id: string; author?: string; title: string; venue: string; address?: string; town: string; starts_at: string; type?: string; price: string; link: string; description?: string; poster?: string; artist?: string; example?: boolean; vip?: string; status?: string };
const money = (v = "", c = "£") => { const t = v.trim(); if (/^(free|0)$/i.test(t)) return "Free"; return /^\d+(\.\d{1,2})?$/.test(t) ? `${c}${Number(t).toFixed(2)}` : t; };
const types = ["All", "Concerts", "Festivals", "Local Gigs", "Online Events"];
const local = (): Gig[] => { try { return JSON.parse(localStorage.getItem("musi-gigs") || "[]"); } catch { return []; } };
const box = "rounded-[24px] border border-white/[.07] bg-[#15111e]", field = "w-full rounded-lg border border-white/10 bg-[#211b2e] px-3 py-2";
const cost = (p: string) => parseFloat(p.replace(/[^0-9.]/g, "")) || 0;
const km = (a: [number, number], b: [number, number]) => 111 * Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180));
const place = (g: Gig) => PLACES[g.town.trim().toLowerCase()];

export default function Gigs() {
  const [gigs, setGigs] = useState<Gig[]>([]), [, setLoaded] = useState(false), [me, setMe] = useState(""), [note, setNote] = useState(""), [adding, setAdding] = useState(false), [favs, setFavs] = useState<string[]>([]);
  const [region, setRegion] = useState("Global"), [here, setHere] = useState<[number, number]>();
  const [type, setType] = useState("All"), [where, setWhere] = useState(""), [days, setDays] = useState(0), [max, setMax] = useState(200);
  const [radius, setRadius] = useState(80), [crowd, setCrowd] = useState<Record<string, { n: number; me: boolean; mates: string[] }>>({}), [pick, setPick] = useState("");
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
  const gone = !!pick && !!me && !gigs.some((g) => g.id === pick);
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
  const pill = (on: boolean) => `flex items-center gap-2 rounded-full border border-purple/60 px-4 py-1.5 ${on ? "bg-purple" : "bg-[#211b2e]"}`;
  return (
    <main className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h1 className="text-3xl font-bold">Gigs</h1><p className="text-slate-300">What’s on near you and around the world.</p></div><a href="/tickets" className="chip !px-5 !py-2.5">My tickets</a>
        <button onClick={() => setAdding(!adding)} className="flex items-center gap-2 rounded-full bg-purple px-6 py-2.5 font-semibold"><Ticket size={19} />List a gig</button></div>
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
      <div className="grid gap-4 xl:grid-cols-[1fr_270px]">
        <div ref={list} className="min-w-0 space-y-4">
          <div className="flex gap-2"><button aria-pressed={region === "Global"} className={pill(region === "Global")} onClick={() => setRegion("Global")}><Globe2 size={16} />Everywhere</button><button aria-pressed={region === "UK"} className={pill(region === "UK")} onClick={() => setRegion("UK")}><MapIcon size={16} />UK</button><button aria-pressed={region === "Nearby"} className={pill(region === "Nearby")} onClick={nearby}><MapPin size={16} />Near me</button></div>
          <GigMap onSpot={setHere} center={region === "Nearby" && here ? here : region === "UK" ? [54, -3] : [30, 0]} zoom={region === "Nearby" && here ? 10 : region === "UK" ? 5 : 2}
            pins={shown.flatMap((g) => { const p = place(g); return p ? [{ at: p, title: g.title, label: `${g.venue}, ${g.town} · ${new Date(g.starts_at).toLocaleDateString()} ${money(g.price)}` }] : []; })} />
          <h2 className="text-xl font-semibold">{region === "Nearby" ? "Coming up near you" : "Coming up"}</h2>
          {!shown.length && <div className={`${box} space-y-2 p-5 text-center`}><p className="text-lg font-bold">Not finding what you’re looking for?</p><p>Explore even more live music events on Ticketmaster.</p><a href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer" className="chip mx-auto w-fit !px-5 !py-2.5">Ticketmaster</a></div>}
          {shown.map((g) => <article key={g.id} data-gig={g.id} className={`${box} ${g.id === pick ? "!border-purple" : ""} relative flex flex-wrap items-center gap-x-4 gap-y-3 p-3`}>
            <div className="h-24 w-24 shrink-0 rounded-2xl bg-cover bg-center sm:w-32" style={{ backgroundImage: `url(${g.poster || "/art/purple.jpg"})` }} />
            <div className="min-w-0 flex-1 basis-40 space-y-1 break-words pr-9"><b className="text-lg leading-tight">{g.title}</b>{g.example && <span className="ml-2 rounded-full bg-slate-700 px-2 text-xs">Example</span>}{g.artist && <p className="text-purple">{g.artist}</p>}<p className="flex gap-2"><MapPin size={16} />{g.venue}, {g.address && `${g.address}, `}{g.town}</p><p className="flex gap-2"><Calendar size={16} />{new Date(g.starts_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>{g.description && <p className="max-w-md text-slate-300">{g.description}</p>}{!!crowd[g.id]?.n && <p className="text-sm text-slate-300">{crowd[g.id].n} going{!!crowd[g.id].mates.length && `, including ${crowd[g.id].mates.join(", ")}`}</p>}</div>
            <span className="ml-auto rounded-full bg-purple/30 px-3 py-1 text-xs">{state(g) === "Live Now" ? "Live now" : ((n) => n <= 1 ? "Within a day" : `In ${n} days`)(Math.ceil((new Date(g.starts_at).getTime() - Date.now()) / 864e5))}</span>
            <span className="text-right"><b className="block text-lg">{money(g.price)}</b>{g.vip && <small>VIP {money(g.vip)}</small>}</span>
            {g.status && g.status !== "approved" && <span className="rounded-full bg-amber-600 px-2 text-xs">{g.status}</span>}
            {db && !!me && g.status === "approved" && <button aria-pressed={!!crowd[g.id]?.me} className={`chip !px-4 !py-2 ${crowd[g.id]?.me ? "ring-2 ring-purple" : ""}`} onClick={() => go(g.id, !crowd[g.id]?.me)}>{crowd[g.id]?.me ? <><Check size={16} />Going</> : "I’m going"}</button>}
            {g.status === "approved" && <button aria-label={`Share ${g.title}`} className="chip !px-4 !py-2" onClick={() => send(g)}><Share2 size={16} />Share</button>}
            {db && !g.example && g.status === "approved" && g.price.toLowerCase() === "free" && <button className="chip !bg-purple" onClick={() => ticket(db!.rpc("claim_ticket", { g: g.id }))}>Get free ticket</button>}
            {db && g.status === "approved" && g.author === me && <button className="chip" onClick={() => { const guest = prompt("Guest’s Musi account email"); if (guest) ticket(db!.rpc("issue_ticket", { g: g.id, guest })); }}>Give a ticket</button>}
            <button aria-label={`Favourite ${g.title}`} aria-pressed={favs.includes(g.id)} onClick={() => fav(g.id)} className="absolute right-2 top-2 grid h-10 w-10 place-items-center"><Heart className={favs.includes(g.id) ? "fill-pink-500 text-pink-500" : "text-purple"} /></button>
            {g.link.startsWith("https://") && <a href={g.link} onClick={() => track("gig_ticket", [g.id])} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-purple px-4 py-2">Get tickets</a>}
            {!g.example && (!db || g.author === me) && <button onClick={() => remove(g.id)} className="text-red-400">Delete</button>}</article>)}
        </div>
        <aside className="space-y-4">
          <div className={`${box} space-y-3 p-5`}><h2 className="text-lg font-semibold">Looking for bigger shows?</h2><p className="text-slate-300">Ticketmaster lists thousands more.</p><a href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer" className="chip w-fit !px-5 !py-2.5">Open Ticketmaster</a></div>
          <div className={`${box} space-y-3 p-4`}><h2 className="flex gap-2 font-bold"><Filter size={18} />Filter gigs</h2>
            <label className="block">Distance when “Nearby”<select value={radius} onChange={(e) => setRadius(+e.target.value)} className={field}>{[10, 25, 80, 160, 500].map((r) => <option key={r} value={r}>{r} km</option>)}</select></label>
            <p>Type of event</p><div className="flex flex-wrap gap-2">{types.map((t) => <button key={t} aria-pressed={type === t} className={pill(type === t)} onClick={() => setType(t)}>{t}</button>)}</div>
            <label className="block">Location<input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Enter a location…" className={field} /></label>
            <label className="block">Date<select value={days} onChange={(e) => setDays(+e.target.value)} className={field}><option value={0}>Any date</option><option value={1}>Next 24 hours</option><option value={7}>This week</option><option value={30}>This month</option></select></label>
            <label className="block">Price up to {max >= 200 ? "£200+" : `£${max}`}<input type="range" min={0} max={200} step={5} value={max} onChange={(e) => setMax(+e.target.value)} className="w-full" /></label>
            <p role="status" className="font-semibold">{shown.length} {shown.length === 1 ? "gig" : "gigs"} found</p></div>
        </aside>
      </div>
    </main>
  );
}
