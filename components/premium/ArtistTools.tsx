"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Lock, Megaphone, Star } from "lucide-react";
import { db } from "@/lib/supabase";
import { useStudio } from "@/lib/store";
import { usePremium } from "@/lib/premium";
type Gig = { id: string; title: string; venue: string; town: string; starts_at: string; poster: string; price: string };
type Song = { id: string; body: string; created_at: string };
type Sent = { id: string; month: string; status: string; note: string };
const SAID: Record<string, string> = { pending: "Waiting for the Musi team to listen", featured: "Picked for Artist Spotlight", passed: "Not picked this time" };
// Draws a picture for stories and posts. It's made on this computer and nothing is uploaded.
async function picture(g: Gig, name: string) {
  await document.fonts.ready; const c = document.createElement("canvas"), x = c.getContext("2d")!; c.width = 1080; c.height = 1350;
  const load = (src: string) => new Promise<HTMLImageElement | null>((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }), pic = await load(g.poster || "/art/stage.jpg"), logo = await load("/wordmark.png");
  x.fillStyle = "#160c2b"; x.fillRect(0, 0, 1080, 1350); if (pic) { const s = Math.max(1080 / pic.width, 1350 / pic.height); x.drawImage(pic, (1080 - pic.width * s) / 2, (1350 - pic.height * s) / 2, pic.width * s, pic.height * s); }
  const shade = x.createLinearGradient(0, 0, 0, 1350); shade.addColorStop(0, "#1a0b3399"); shade.addColorStop(0.45, "#1a0b33aa"); shade.addColorStop(1, "#0b0911f5"); x.fillStyle = shade; x.fillRect(0, 0, 1080, 1350);
  if (logo) x.drawImage(logo, 80, 80, 210, (210 * logo.height) / logo.width);
  const write = (t: string, size: number, y: number, weight = 800, colour = "#fff", most = 3) => { x.fillStyle = colour; const face = weight > 700 ? "Outfit Variable" : "Figtree Variable"; x.font = `${weight} ${size}px "${face}",sans-serif`; const lines: string[] = []; let line = ""; for (const w of t.split(/\s+/)) { if (x.measureText(`${line} ${w}`.trim()).width > 920 && line) { lines.push(line); line = w; } else line = `${line} ${w}`.trim(); } lines.push(line); const show = lines.slice(0, most); show.forEach((l, i) => x.fillText(l, 80, y + i * size * 1.12, 920)); return y + show.length * size * 1.12; };
  const d = new Date(g.starts_at); let y = write(name, 46, 720, 600, "#e9d5ff", 1) + 40; y = write(g.title, 104, y + 40, 800) + 10;
  y = write(`${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" })}`, 46, y, 700, "#fff", 2) + 12; write(`${g.venue}, ${g.town}${g.price ? ` · ${g.price}` : ""}`, 42, y, 500, "#e2e8f0", 2);
  const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `${g.title.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "Gig"}.png`; a.click();
}
export default function ArtistTools({ go }: { go: (t: string) => void }) {
  const tier = usePremium((s) => s.tier), me = useStudio((s) => s.me), [gigs, setGigs] = useState<Gig[]>([]), [songs, setSongs] = useState<Song[]>([]), [sent, setSent] = useState<Sent[]>([]), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const uid = (await db!.auth.getSession()).data.session?.user.id ?? "";
    const [a, b, c] = await Promise.all([db!.from("gigs").select("id,title,venue,town,starts_at,poster,price").eq("author", uid).eq("status", "approved").gte("starts_at", new Date().toISOString()).order("starts_at"), db!.from("posts").select("id,body,created_at").eq("author", uid).eq("removed", false).eq("plus_only", false).neq("audio", "").order("created_at", { ascending: false }).limit(50), db!.from("spotlight_submissions").select("id,month,status,note").eq("artist", uid).order("month", { ascending: false }).limit(12)]);
    setGigs((a.data ?? []) as Gig[]); setSongs((b.data ?? []) as Song[]); setSent((c.data ?? []) as Sent[]);
  }, []);
  useEffect(() => { if (tier === "artist") load(); }, [tier, load]);
  if (tier !== "artist") return <section className="glass space-y-3 p-6 text-center"><Lock className="mx-auto text-purple" /><h2 className="text-xl font-bold">Gig and Spotlight tools</h2><p className="text-slate-300">Tell your followers about a gig, make a share picture and send songs to the Musi team with musi+ Artist.</p><button className="rounded-full bg-purple px-6 py-2.5 font-semibold" onClick={() => go("Membership")}>See plans</button></section>;
  const month = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" }).slice(0, 7), done = sent.find((s) => s.month.startsWith(month));
  const send = async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); const { error } = await db!.rpc("spotlight_send", { p: f.get("song"), words: f.get("pitch") }); setBusy(false); setNote(error?.message ?? "Sent. The Musi team will have a listen."); load(); };
  const shout = async (g: Gig) => { if (!confirm(`Tell all your followers about ${g.title}? You can only do this once for each gig.`)) return; setBusy(true); const { data, error } = await db!.rpc("gig_shout", { g: g.id }); setBusy(false); setNote(error?.message ?? `Sent to ${data} ${data === 1 ? "follower" : "followers"}.`); };
  return <div className="space-y-5"><p role="status" className="text-purple empty:hidden">{note}</p>
    <section className="glass space-y-3 p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><Star className="text-purple" />Artist Spotlight</h2><p className="text-slate-300">Send one song a month. The Musi team listens to every one and picks by hand. Being a member lets you send a song in; it doesn’t promise you a place.</p>
      {done ? <p className="rounded-2xl bg-line/60 px-4 py-3"><b>This month:</b> {SAID[done.status]}{done.note && `. “${done.note}”`}</p> : songs.length ? <form onSubmit={send} className="space-y-3"><label className="block font-semibold">Song<select name="song" className="mt-1 w-full rounded-xl bg-line px-3 font-normal">{songs.map((s) => <option key={s.id} value={s.id}>{(s.body === "🎵" ? "Untitled song" : s.body).slice(0, 60)} · {new Date(s.created_at).toLocaleDateString("en-GB")}</option>)}</select></label><label className="block font-semibold">Tell us about it<textarea name="pitch" required minLength={10} maxLength={500} rows={3} placeholder="Who made it, and what it’s about" className="mt-1 w-full rounded-xl bg-line px-3 py-2 font-normal" /></label><button disabled={busy} className="rounded-full bg-purple px-6 py-2.5 font-semibold disabled:opacity-50">Send my song</button></form> : <p className="text-slate-400">Post a song first. <Link href="/studio" className="underline">Make one in Tunio</Link></p>}
      {sent.filter((s) => s !== done).map((s) => <p key={s.id} className="text-sm text-slate-400">{new Date(s.month).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}: {SAID[s.status]}</p>)}</section>
    <section className="glass space-y-3 p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><Megaphone className="text-purple" />Promote a gig</h2>{gigs.map((g) => <div key={g.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-line/50 p-4"><p className="mr-auto min-w-0"><b>{g.title}</b><span className="block text-slate-400">{g.venue}, {new Date(g.starts_at).toLocaleDateString("en-GB", { dateStyle: "medium" })}</span></p><button className="chip" onClick={() => picture(g, me.name).then(() => setNote("Your picture is in your downloads."))}><Download size={15} />Share picture</button><button disabled={busy} className="chip !bg-purple" onClick={() => shout(g)}><Megaphone size={15} />Tell my followers</button></div>)}{!gigs.length && <p className="text-slate-400">Your approved upcoming gigs appear here. <Link href="/gigs" className="underline">List a gig</Link></p>}</section></div>;
}
