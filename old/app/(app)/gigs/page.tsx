"use client";
import { useCallback, useEffect, useState } from "react";
import { Calendar, Filter, Heart, MapPin, Music, Search, Star, Ticket } from "lucide-react";
import { db } from "@/lib/supabase";
import { squareImage } from "@/lib/image";
import { PLACES, UK } from "@/lib/places";

type Gig = { id: string; author?: string; title: string; venue: string; address?: string; town: string; starts_at: string; type?: string; price: string; link: string; description?: string; poster?: string; artist?: string; example?: boolean; vip?: string; status?: string };
const money = (v = "", c = "£") => { const t = v.trim(); if (/^(free|0)$/i.test(t)) return "Free"; return /^\d+(\.\d{1,2})?$/.test(t) ? `${c}${Number(t).toFixed(2)}` : t; };
const types = ["All", "Concerts", "Festivals", "Local Gigs", "Online Events"];
const local = (): Gig[] => { try { return JSON.parse(localStorage.getItem("musi-gigs") || "[]"); } catch { return []; } };
const box = "rounded-2xl border border-purple/50 bg-[#150a2e]", field = "w-full rounded-lg border border-purple/40 bg-[#1d0f3d] px-3 py-2";
const cost = (p: string) => parseFloat(p.replace(/[^0-9.]/g, "")) || 0;
const km = (a: [number, number], b: [number, number]) => 111 * Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180));
const place = (g: Gig) => PLACES[g.town.trim().toLowerCase()];

export default function Gigs() {
  const [gigs, setGigs] = useState<Gig[]>([]), [, setLoaded] = useState(false), [me, setMe] = useState(""), [note, setNote] = useState(""), [adding, setAdding] = useState(false), [favs, setFavs] = useState<string[]>([]);
  const [region, setRegion] = useState("Global"), [here, setHere] = useState<[number, number]>(), [zoom, setZoom] = useState(1), [picked, setPicked] = useState<Gig>();
  const [type, setType] = useState("All"), [where, setWhere] = useState(""), [days, setDays] = useState(0), [max, setMax] = useState(200);
  const [radius, setRadius] = useState(80);
  const load = useCallback(async () => {
    if (!db) { setGigs(local()); setLoaded(true); return; }
    const { data, error } = await db.from("gigs").select().order("starts_at");
    setGigs((data as Gig[]) ?? []); setLoaded(true); if (error) setNote(error.message); setMe((await db.auth.getUser()).data.user?.id ?? "");
  }, []);
  useEffect(() => { load(); try { setFavs(JSON.parse(localStorage.getItem("musi-favs") || "[]")); } catch {} }, [load]);
  const all = gigs;
  const state = (g: Gig) => { const t = new Date(g.starts_at).getTime() - Date.now(); return t > 0 ? "Upcoming" : t > -144e5 ? "Live Now" : "Past"; };
  const shown = all.filter((g) => {
    const p = place(g), t = new Date(g.starts_at).getTime();
    return state(g) !== "Past" && (type === "All" || g.type === type) && `${g.title} ${g.artist ?? ""} ${g.venue} ${g.town} ${g.address ?? ""}`.toLowerCase().includes(where.toLowerCase()) && (!days || t < Date.now() + days * 864e5) && (max >= 200 || cost(g.price) <= max)
      && (region !== "UK" || UK.includes(g.town.trim().toLowerCase())) && (region !== "Nearby" || !here || (!!p && km(here, p) < radius));
  });
  const nearby = () => {
    setRegion("Nearby"); setNote("Finding gigs near you…");
    navigator.geolocation?.getCurrentPosition((p) => { setHere([p.coords.latitude, p.coords.longitude]); setNote(""); }, () => { setRegion("Global"); setNote("Location is off. Type your town in the Location box instead."); });
  };
  const view = region === "UK" ? { s: 6, x: 49.2, y: 25 } : region === "Nearby" && here ? { s: 6, x: ((here[1] + 180) / 360) * 100, y: ((84 - here[0]) / 144) * 100 } : { s: 1, x: 50, y: 50 };
  const scale = view.s * zoom;
  const pins: { p: [number, number]; list: Gig[] }[] = [];
  all.forEach((g) => { const p = place(g); if (!p) return; const near = pins.find((c) => km(c.p, p) < 900 / scale); if (near) near.list.push(g); else pins.push({ p, list: [g] }); });
  const fav = (id: string) => { const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]; setFavs(next); try { localStorage.setItem("musi-favs", JSON.stringify(next)); } catch {} };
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
  const pill = (on: boolean) => `rounded-full border border-purple/60 px-4 py-1.5 ${on ? "bg-purple" : "bg-[#1d0f3d]"}`;
  return (
    <main className="space-y-4 p-4">
      <div className="flex flex-wrap items-center gap-4"><Ticket size={64} className="-rotate-12 text-purple drop-shadow-[0_0_10px_#a855f7]" />
        <div className="mr-auto"><h1 className="text-4xl font-black">Gigs ✦</h1><p>Find and share live music events near you and around the world!</p></div>
        <Music size={40} className="hidden text-purple sm:block" /><Star size={36} className="hidden text-purple sm:block" />
        <button onClick={() => setAdding(!adding)} className="flex items-center gap-2 rounded-xl bg-purple px-8 py-3 text-lg font-bold shadow-lg shadow-purple/50"><Ticket />List a Gig</button></div>
      <p aria-live="polite" className="text-purple">{note}</p>
      {adding && <form onSubmit={add} className={`${box} grid gap-2 p-4 sm:grid-cols-2`}>
        {[["title", "Event name"], ["venue", "Venue"], ["town", "Town or city"], ["address", "Full address"], ["price", "Price: 12.50 or Free"], ["vip", "VIP price (optional)"], ["link", "Ticket link (https)"], ["artist", "Artist or performers"]].map(([n, l], i) => <input key={n} name={n} aria-label={l} placeholder={l} required={i < 3} maxLength={100} className={field} />)}
        <select name="currency" aria-label="Currency" className={field}><option>£</option><option>$</option><option>€</option></select>
        <input name="starts_at" aria-label="Date and time" type="datetime-local" required className={field} />
        <select name="type" aria-label="Event type" className={field}>{types.slice(1).map((t) => <option key={t}>{t}</option>)}</select>
        <textarea name="description" aria-label="Description" placeholder="Description" maxLength={1000} className={field} />
        <label>Poster<input name="image" type="file" accept="image/*" className={field} /></label>
        <button className="rounded-lg bg-purple py-2 font-bold sm:col-span-2">Publish gig</button></form>}
      <div className="grid gap-4 xl:grid-cols-[1fr_270px]">
        <div className="min-w-0 space-y-4">
          <section aria-label="Gig map" className={`${box} relative overflow-hidden`}>
            <div className="relative aspect-[5/2] transition-transform duration-500" style={{ transform: `scale(${scale})`, transformOrigin: `${view.x}% ${view.y}%` }}>
              <img src="/art/world.svg" alt="World map" className="h-full w-full opacity-90" />
              {pins.map(({ p, list }) => <button key={list[0].id} aria-label={`${list.length} gigs near ${list[0].town}`} onClick={() => setPicked(list[0])} className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${((p[1] + 180) / 360) * 100}%`, top: `${((84 - p[0]) / 144) * 100}%`, scale: String(1 / scale), transformOrigin: "bottom" }}>
                <svg width="34" height="44" viewBox="0 0 34 44" className="block"><path d="M17 43C10 32 2 26 2 16a15 15 0 0 1 30 0c0 10-8 16-15 27z" fill={state(list[0]) === "Live Now" ? "#4ade80" : state(list[0]) === "Past" ? "#64748b" : "#9333ea"} stroke="white" strokeWidth="2" /><text x="17" y="22" textAnchor="middle" fontSize="15" fontWeight="bold" fill="white">{list.length > 1 ? list.length : "♪"}</text></svg></button>)}
            </div>
            <div className="absolute left-3 top-3 flex gap-1"><button className={pill(region === "Global")} onClick={() => { setRegion("Global"); setZoom(1); }}>🌐 Global</button><button className={pill(region === "UK")} onClick={() => { setRegion("UK"); setZoom(1); }}>🇬🇧 UK</button><button className={pill(region === "Nearby")} onClick={nearby}>📍 Nearby</button></div>
            <div className="absolute right-3 top-3 flex flex-col rounded-lg bg-[#1d0f3d] text-xl"><button aria-label="Zoom in" className="px-3" onClick={() => setZoom(Math.min(4, zoom * 1.5))}>+</button><button aria-label="Zoom out" className="px-3" onClick={() => setZoom(Math.max(1, zoom / 1.5))}>−</button></div>
            <ul className="absolute bottom-3 left-3 hidden rounded-xl bg-[#1d0f3d]/90 p-2 text-xs sm:block"><li>🟢 Live Now</li><li>🟣 Upcoming</li><li>⚪ Past Events</li></ul>
            {picked && <button onClick={() => setPicked(undefined)} className="absolute bottom-3 right-3 rounded-xl border border-purple bg-[#1d0f3d] p-3 text-left"><b className="block">{picked.venue}, {picked.town}</b>{picked.title} · {new Date(picked.starts_at).toLocaleDateString()} · {money(picked.price)} ✕</button>}
          </section>
          <h2 className="flex items-center gap-2 text-lg font-bold"><Star /><a href="/tickets" className="chip order-last ml-auto">My Tickets</a>Upcoming Gigs {region === "Nearby" && "Near You"}</h2>
          {!shown.length && <div className={`${box} space-y-2 p-5 text-center`}><p className="text-lg font-bold">Not finding what you’re looking for?</p><p>Explore even more live music events on Ticketmaster.</p><a href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer" className="chip mx-auto w-fit !bg-blue-600">Ticketmaster ↗</a></div>}
          {shown.map((g) => <article key={g.id} className={`${box} flex flex-wrap items-center gap-4 p-3`}>
            <div className="h-24 w-32 rounded-xl bg-cover bg-center" style={{ backgroundImage: `url(${g.poster || "/art/purple.jpg"})` }} />
            <div className="mr-auto space-y-1"><b className="text-lg">{g.title}</b>{g.example && <span className="ml-2 rounded-full bg-slate-700 px-2 text-xs">Example</span>}{g.artist && <p className="text-purple">{g.artist}</p>}<p className="flex gap-2"><MapPin size={16} />{g.venue}, {g.address && `${g.address}, `}{g.town}</p><p className="flex gap-2"><Calendar size={16} />{new Date(g.starts_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>{g.description && <p className="max-w-md text-slate-300">{g.description}</p>}</div>
            <span className="rounded-full bg-purple/30 px-3 py-1 text-xs">{state(g) === "Live Now" ? "Live now" : `Live in ${Math.ceil((new Date(g.starts_at).getTime() - Date.now()) / 864e5)} days`}</span>
            <span className="text-right"><b className="block text-lg">{money(g.price)}</b>{g.vip && <small>VIP {money(g.vip)}</small>}</span>
            {g.status && g.status !== "approved" && <span className="rounded-full bg-amber-600 px-2 text-xs">{g.status}</span>}
            {db && !g.example && g.status === "approved" && g.price.toLowerCase() === "free" && <button className="chip !bg-purple" onClick={() => ticket(db!.rpc("claim_ticket", { g: g.id }))}>Get free ticket</button>}
            {db && g.status === "approved" && g.author === me && <button className="chip" onClick={() => { const guest = prompt("Guest’s Musi account email"); if (guest) ticket(db!.rpc("issue_ticket", { g: g.id, guest })); }}>Give a ticket</button>}
            <button aria-label={`Favourite ${g.title}`} aria-pressed={favs.includes(g.id)} onClick={() => fav(g.id)}><Heart className={favs.includes(g.id) ? "fill-pink-500 text-pink-500" : "text-purple"} /></button>
            {g.link.startsWith("https://") && <a href={g.link} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-purple px-4 py-2">Get Tickets →</a>}
            {!g.example && (!db || g.author === me) && <button onClick={() => remove(g.id)} className="text-red-400">Delete</button>}</article>)}
        </div>
        <aside className="space-y-4">
          <div className={`${box} space-y-3 p-5 text-center`}><p className="-rotate-3 text-2xl font-black italic">Not finding what you’re looking for?</p><p>Check out Ticketmaster for more live events!</p><a href="https://www.ticketmaster.co.uk" target="_blank" rel="noopener noreferrer" className="block rounded-full bg-blue-600 py-2 text-lg font-bold italic">ticketmaster ↗</a><Ticket size={48} className="mx-auto -rotate-12 text-purple" /></div>
          <div className={`${box} space-y-3 p-4`}><h2 className="flex gap-2 font-bold"><Filter size={18} />Filter Gigs</h2>
            <label className="block">Distance when “Nearby”<select value={radius} onChange={(e) => setRadius(+e.target.value)} className={field}>{[10, 25, 80, 160, 500].map((r) => <option key={r} value={r}>{r} km</option>)}</select></label>
            <p>Event Type</p><div className="flex flex-wrap gap-2">{types.map((t) => <button key={t} className={pill(type === t)} onClick={() => setType(t)}>{t}</button>)}</div>
            <label className="block">Location<input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Enter a location…" className={field} /></label>
            <label className="block">Date<select value={days} onChange={(e) => setDays(+e.target.value)} className={field}><option value={0}>Any Date</option><option value={1}>Next 24 hours</option><option value={7}>This week</option><option value={30}>This month</option></select></label>
            <label className="block">Price up to {max >= 200 ? "£200+" : `£${max}`}<input type="range" min={0} max={200} step={5} value={max} onChange={(e) => setMax(+e.target.value)} className="w-full" /></label>
            <p className="flex justify-center gap-2 rounded-lg bg-purple py-2 font-bold"><Search size={18} />{shown.length} gigs found</p></div>
        </aside>
      </div>
    </main>
  );
}
