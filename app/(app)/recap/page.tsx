"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { recapYear } from "@/lib/recap";
import { useStudio } from "@/lib/store";
import { db } from "@/lib/supabase";

type R = Record<"year" | "posts" | "songs" | "ideas" | "likes" | "comments" | "given" | "followers" | "practice" | "streak" | "lives" | "hearts" | "collabs" | "groups" | "messages", number> & { best: { body: string; likes: number } | null; month: string | null; tag: string | null; joined: boolean };
const LOOKS = ["from-[#7c3aed] to-[#2e1065]", "from-[#be185d] to-[#3b0764]", "from-[#0f766e] to-[#172554]", "from-[#c2410c] to-[#4a044e]", "from-[#4338ca] to-[#083344]"];
const n = (v: number, one: string, many = `${one}s`) => `${v.toLocaleString()} ${v === 1 ? one : many}`;
// What kind of year it was, from what they did most.
const kind = (r: R) => { const l: [number, string, string][] = [[r.songs * 3, "The Songsmith", "You put your music out there."], [r.ideas * 3, "The Spark", "You started things other people could build on."], [r.practice * 2, "The Grafter", "You kept turning up."], [r.lives * 6, "The Performer", "You played for whoever was there."], [r.collabs * 5, "The Bandmate", "You make things better with other people."], [r.given + r.messages / 4, "The Biggest Fan", "You had something kind to say."]]; const t = l.sort((a, b) => b[0] - a[0])[0]; return t[0] > 0 ? t : [0, "The Newcomer", "Next year’s going to be loud."] as [number, string, string]; };
async function picture(r: R, name: string) {
  await document.fonts.ready; const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const g = c.getContext("2d")!, bg = g.createLinearGradient(0, 0, 1080, 1350); bg.addColorStop(0, "#7c3aed"); bg.addColorStop(1, "#1e0b45"); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = "#ffffff14"; for (let i = 0; i < 27; i++) { const h = 120 + 420 * Math.abs(Math.sin(i * 1.3)); g.beginPath(); g.roundRect(i * 40 + 6, 1350 - h, 24, h + 20, 12); g.fill(); }
  const font = (s: number, w = 800) => { g.font = `${w} ${s}px "Outfit Variable", sans-serif`; }, logo = new Image(); logo.src = "/wordmark.png"; try { await logo.decode(); g.drawImage(logo, 80, 80, 250, 250 * logo.height / logo.width); } catch {}
  g.fillStyle = "#fff"; g.textAlign = "right"; font(64); g.fillText(String(r.year), 1000, 150); g.textAlign = "left"; font(46, 600); g.fillStyle = "#e9d5ff"; g.fillText(`${name.slice(0, 26)}’s year`, 80, 330); g.fillStyle = "#fff"; font(96); g.fillText(kind(r)[1], 80, 440, 920);
  const rows: [string, string][] = [[r.posts.toLocaleString(), "posts"], [r.likes.toLocaleString(), "likes"], [r.followers.toLocaleString(), "new followers"], ...(r.songs ? [[r.songs.toLocaleString(), "songs shared"] as [string, string]] : []), ...(r.streak > 1 ? [[r.streak.toLocaleString(), "day practice streak"] as [string, string]] : []), ...(r.collabs ? [[r.collabs.toLocaleString(), "collabs"] as [string, string]] : [])]; rows.slice(0, 6).forEach(([v, l], i) => { const x = 80 + (i % 2) * 470, y = 620 + Math.floor(i / 2) * 210; g.fillStyle = "#fff"; font(110); g.fillText(v, x, y, 420); g.fillStyle = "#e9d5ff"; font(38, 500); g.fillText(l, x, y + 54); });
  for (const q of [0.85, 0.7, 0.5]) { const d = c.toDataURL("image/jpeg", q); if (d.length < 390000) return d; } return c.toDataURL("image/jpeg", 0.35);
}
export default function Recap() {
  const year = recapYear(), name = useStudio((s) => s.me.name) || "You", [r, setR] = useState<R | null>(null), [at, setAt] = useState(0), [note, setNote] = useState("Adding up your year…"), [busy, setBusy] = useState(false);
  useEffect(() => { if (year && db) db.rpc("my_recap", { y: year }).then(({ data, error }) => { if (error) setNote(error.message); else { setR(data as R); setNote(""); } }); }, [year]);
  const slides = useMemo(() => { if (!r) return []; const k = kind(r), s: [string, string, string][] = [["", `Your ${r.year} on Musi`, r.joined ? "The year you joined. Let’s see how it went." : "Let’s see how it went."]];
    if (r.posts) s.push([r.posts.toLocaleString(), r.posts === 1 ? "post" : "posts", [r.songs && n(r.songs, "song"), r.ideas && n(r.ideas, "idea spark"), r.month && `busiest in ${r.month}`].filter(Boolean).join(", ")]);
    if (r.likes || r.comments) s.push([r.likes.toLocaleString(), r.likes === 1 ? "like" : "likes", r.comments ? `and ${n(r.comments, "comment")} from other people` : "from other people"]);
    if (r.best) s.push([`♥ ${r.best.likes}`, "Your most loved post", ["🎵", "📷"].includes(r.best.body) ? "It didn’t even need words." : `“${r.best.body}”`]);
    if (r.practice) s.push([r.practice.toLocaleString(), r.practice === 1 ? "day of practice" : "days of practice", r.streak > 1 ? `Your longest streak was ${r.streak} days in a row.` : "Every one counts."]);
    if (r.lives) s.push([r.lives.toLocaleString(), r.lives === 1 ? "live" : "lives", r.hearts ? `People sent you ${n(r.hearts, "heart")}.` : "You got up there and played."]);
    if (r.collabs || r.groups || r.followers) s.push([(r.followers || r.groups || r.collabs).toLocaleString(), r.followers ? (r.followers === 1 ? "new follower" : "new followers") : r.groups ? (r.groups === 1 ? "group" : "groups") : r.collabs === 1 ? "collab" : "collabs", [r.followers && r.groups && n(r.groups, "group"), (r.followers || r.groups) && r.collabs && n(r.collabs, "collab"), r.messages && n(r.messages, "group message")].filter(Boolean).join(", ")]);
    if (r.tag) s.push([`#${r.tag}`, "Your hashtag of the year", ""]); s.push(["", k[1], k[2]]); return s; }, [r]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") setAt((a) => Math.min(slides.length - 1, a + 1)); if (e.key === "ArrowLeft") setAt((a) => Math.max(0, a - 1)); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [slides.length]);
  if (!year) return <main className="mx-auto max-w-lg space-y-3 p-6 text-center"><img src="/mascot/sleep.svg" alt="" className="mx-auto h-36" /><h1 className="text-3xl font-bold">See you on 1 December</h1><p className="text-slate-300">That’s when your Musi Recap comes out.</p><Link href="/home" className="chip mx-auto w-fit">Back home</Link></main>;
  if (!r) return <main className="p-6"><p role="status">{note}</p></main>;
  const [big, title, text] = slides[at], last = at === slides.length - 1;
  const post = async () => { setBusy(true); const { error } = await db!.from("posts").insert({ body: `My ${r.year} on Musi: ${kind(r)[1]} #musirecap`, image: await picture(r, name), kind: "post" }); setBusy(false); setNote(error ? error.message : "Posted to Community!"); };
  const save = async () => { const a = document.createElement("a"); a.href = await picture(r, name); a.download = `musi-recap-${r.year}.jpg`; a.click(); setNote("Picture saved. Share it anywhere."); };
  return (
    <main className="mx-auto flex h-full min-h-[520px] max-w-3xl flex-col p-4 sm:p-6"><section aria-roledescription="carousel" aria-label="Musi Recap" className={`relative flex flex-1 flex-col overflow-hidden rounded-[32px] bg-gradient-to-br p-6 sm:p-10 ${LOOKS[at % LOOKS.length]}`}>
      <div className="flex gap-1.5" aria-hidden>{slides.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= at ? "bg-white" : "bg-white/25"}`} />)}</div>
      <div key={at} aria-live="polite" className="recap my-auto space-y-3 text-center">{(at === 0 || last) && <img src={`/mascot/${last ? "cheer" : "wave"}.svg`} alt="" className="mx-auto h-40 sm:h-52" />}{big && <p className="break-words font-extrabold leading-none [font-family:'Outfit_Variable']" style={{ fontSize: big.length > 6 ? "clamp(40px,9vw,84px)" : "clamp(80px,20vw,170px)" }}>{big}</p>}<h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>{text && <p className="mx-auto max-w-lg break-words text-lg text-white/85">{text}</p>}
        {last && <div className="flex flex-wrap justify-center gap-3 pt-3"><button disabled={busy} onClick={post} className="rounded-full bg-white px-6 py-3 font-semibold text-[#4c1d95] disabled:opacity-60">{busy ? "Posting…" : "Share to Community"}</button><button onClick={save} className="flex items-center gap-2 rounded-full bg-black/30 px-6 py-3 font-semibold"><Download size={17} />Save picture</button></div>}<p role="status" className="empty:hidden">{note}</p></div>
      <div className="flex justify-between"><button aria-label="Back" disabled={!at} onClick={() => setAt(at - 1)} className="grid h-12 w-12 place-items-center rounded-full bg-black/25 disabled:opacity-30"><ChevronLeft /></button>{last ? <button className="rounded-full bg-black/25 px-5" onClick={() => { setAt(0); setNote(""); }}>Watch again</button> : <button aria-label="Next" onClick={() => setAt(at + 1)} className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#4c1d95]"><ChevronRight /></button>}</div></section></main>
  );
}
