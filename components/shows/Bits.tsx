"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Ticket, UsersRound } from "lucide-react";
import { INK, type Who } from "@/components/fans/Bits";
import { field, when } from "@/lib/explore";
import { PLACES } from "@/lib/places";
import { track } from "@/lib/premium";
import { db } from "@/lib/supabase";
import { find, saveSpot, type Spot } from "@/lib/where";
export type Gig = { id: string; title: string; artist: string; venue: string; town: string; starts: string; type: string; genre: string; price: string; link: string; poster: string; by: Who; mine: boolean; buddies: number };
const km = (a: Spot, b: Spot) => 111 * Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180));
// The town they typed, plus any others we know that are close by.
export const around = (town: string, far = 25) => { const k = town.trim().toLowerCase(), at = PLACES[k]; return [town.trim(), ...(at ? Object.keys(PLACES).filter((n) => n !== k && km(at, PLACES[n]) <= far) : [])]; };
const keep = (t: string) => { try { localStorage.setItem("musi-town", t); } catch {} };
// Remembers their town. Starts with the one on their profile.
export function useTown() {
  const [town, set] = useState<string | null>(null);
  useEffect(() => { let t = ""; try { t = localStorage.getItem("musi-town") ?? ""; } catch {} if (t) return set(t); (async () => { const id = (await db!.auth.getSession()).data.session?.user.id, { data } = id ? await db!.from("profiles").select("location").eq("id", id).maybeSingle() : { data: null }; set(String(data?.location ?? "").split(",")[0].trim()); })(); }, []);
  return [town, (t: string) => { keep(t); set(t); }] as const;
}
export function TownPick({ town, onTown }: { town: string; onTown: (t: string) => void }) {
  const [text, setText] = useState(town), [note, setNote] = useState(""); useEffect(() => setText(town), [town]);
  const here = async () => { setNote("Finding you…"); try { const at = await find(); saveSpot(at); const near = Object.entries(PLACES).map(([n, p]) => [n, km(at, p)] as const).sort((a, b) => a[1] - b[1])[0]; if (near[1] > 60) return setNote("You’re not near a town we know yet. Type yours instead."); setNote(""); onTown(near[0].replace(/\b\w/g, (c) => c.toUpperCase())); } catch { setNote("Musi couldn’t find you. Type your town instead."); } };
  return <form className="glass flex flex-wrap items-end gap-3 p-4" onSubmit={(e) => { e.preventDefault(); onTown(text.trim()); }}><label className="min-w-0 flex-1 basis-52 font-semibold">Your town or city<input className={field} maxLength={60} placeholder="e.g. Leeds" value={text} onChange={(e) => setText(e.target.value)} /></label><button className="rounded-lg bg-purple px-6 py-2.5 font-semibold">Look</button><button type="button" className="chip !px-4 !py-2.5" onClick={here}><MapPin size={17} />Find me</button><p role="status" className="basis-full text-amber-200 empty:hidden">{note}</p></form>;
}
export const venueLink = (v: string, t: string) => `/discover?tab=venues&venue=${encodeURIComponent(v)}&town=${encodeURIComponent(t)}`;
export const cityLink = (t: string) => `/discover?tab=cities&town=${encodeURIComponent(t)}`;
// Tiles without a picture share one of three close purples, so a grid of them looks like a set.
const DIM = ["#2a1f3d", "#241f2a", "#33214f"];
export const shade = (s: string) => DIM[Array.from(s).reduce((n, c) => n + c.charCodeAt(0), 0) % 3];
export function GigCard({ g, children }: { g: Gig; children?: React.ReactNode }) {
  const router = useRouter(), soon = +new Date(g.starts) > Date.now();
  return <article className="glass flex min-w-0 flex-col overflow-hidden"><div className="relative aspect-[16/9] bg-cover bg-center" style={g.poster ? { backgroundImage: `url(${g.poster})` } : { background: `${shade(g.title)}` }}><b className="absolute left-3 top-3 rounded-lg bg-black/75 px-3 py-1">{+new Date(g.starts) > Date.now() - 144e5 && !soon ? "On now" : when(g.starts)}</b></div>
    <div className="flex flex-1 flex-col gap-2 p-5"><h3 className="break-words text-xl font-bold">{g.title}</h3>{g.artist && <p className="break-words font-semibold text-purple">{g.artist}</p>}<p className="break-words text-slate-300">{g.venue ? <Link className="underline" href={venueLink(g.venue, g.town)}>{g.venue}</Link> : null}{g.venue && g.town && ", "}{g.town && <Link className="underline" href={cityLink(g.town)}>{g.town}</Link>}</p><p className="text-slate-400">{[g.genre, g.price].filter(Boolean).join(" · ")}</p>{children}
      <div className="mt-auto flex flex-wrap gap-2 pt-2">{soon && (g.link ? <a href={g.link} target="_blank" rel="noopener noreferrer nofollow" className="chip !bg-purple !px-4" onClick={() => track("gig_ticket", [g.id])}><Ticket size={16} />Tickets</a> : <Link href={`/gigs?find=${encodeURIComponent(g.title)}`} className="chip !bg-purple !px-4"><Ticket size={16} />Tickets and info</Link>)}{soon && <button className="chip !px-4" onClick={() => router.push(`/discover?tab=buddy&gig=${g.id}`)}><UsersRound size={16} />{g.buddies ? `Gig Buddy · ${g.buddies}` : "Gig Buddy"}</button>}</div></div></article>;
}
export const Grid = ({ list }: { list: Gig[] }) => <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((g) => <GigCard key={g.id} g={g} />)}</div>;
export const AddGig = ({ words }: { words: string }) => <div className="glass space-y-3 p-6 text-center"><p className="text-slate-300">{words}</p><Link href="/gigs" className="chip mx-auto w-fit !bg-purple !px-5 !py-2.5">List a gig</Link></div>;
