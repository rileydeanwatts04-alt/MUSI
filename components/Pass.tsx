"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import Link from "next/link";
import { label } from "@/lib/badges";
import { main } from "@/lib/explore";
import { db } from "@/lib/supabase";
type P = { id: string; name: string; handle: string | null; avatar: string; role: string; official: boolean; tags: string[]; badges: string[]; plus: string; created_at: string };
type Kind = readonly [id: string, title: string, a: string, b: string, ink: string];
const W = 1080, H = 1640;
const ALL: Kind[] = [["founder", "FOUNDER", "#f59e0b", "#7c2d12", "#2b1500"], ["partner", "PARTNER", "#fbbf24", "#92400e", "#2b1500"], ["staff", "STAFF", "#a855f7", "#3b0764", "#ffffff"], ["admin", "ADMIN", "#e11d48", "#4c0519", "#ffffff"], ["moderator", "MODERATOR", "#0284c7", "#082f49", "#ffffff"], ["musivision-council", "musiVISION COUNCIL", "#0d9488", "#042f2e", "#ffffff"], ["artist", "ARTIST", "#db2777", "#500724", "#ffffff"], ["vip", "VIP", "#6366f1", "#1e1b4b", "#ffffff"], ["ultra", "musi ULTRA", "#c026d3", "#1e1b4b", "#ffffff"], ["member", "MEMBER", "#7c3aed", "#1e1b4b", "#ffffff"]];
// Only passes this person has really earned. It comes from the role and badges the Musi team gave them.
const mine = (p: P) => ALL.filter(([k]) => k === "member" || (k === "founder" ? p.role === "founder" : k === "admin" ? p.role === "admin" || p.badges.includes("admin") : k === "ultra" ? p.plus === "ultra" : k === "artist" ? p.badges.includes("artist") || p.tags.some((t) => t !== "Fan" && t !== "Listener") : p.badges.includes(k)));
const load = (src: string) => new Promise<HTMLImageElement | null>((ok) => { if (!src) return ok(null); const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
async function draw(c: HTMLCanvasElement, p: P, [, title, a, b, ink]: Kind) {
  const x = c.getContext("2d")!, face = getComputedStyle(document.body).fontFamily; await document.fonts.ready; const [photo, logo] = await Promise.all([load(p.avatar), load("/wordmark.png")]); c.width = W; c.height = H;
  const text = (t: string, y: number, size: number, weight: number, colour: string, wide = W - 160) => { x.font = `${weight} ${size}px ${face}`; while (x.measureText(t).width > wide && size > 26) x.font = `${weight} ${(size -= 2)}px ${face}`; let s = t; while (x.measureText(s).width > wide && s.length > 2) s = `${s.slice(0, -2)}…`; x.fillStyle = colour; x.textAlign = "center"; x.fillText(s, W / 2, y); };
  const box = (l: number, t: number, w: number, h: number, r: number) => { x.beginPath(); x.roundRect(l, t, w, h, r); };
  x.clearRect(0, 0, W, H); box(0, 0, W, H, 72); x.save(); x.clip(); x.fillStyle = "#120c1e"; x.fillRect(0, 0, W, H);
  let g = x.createLinearGradient(0, 0, W, 860); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, 760);
  // Sound waves across the top, different for every person.
  x.fillStyle = "rgba(255,255,255,.13)"; for (let i = 0; i < 36; i++) { const n = parseInt(p.id.replace(/-/g, "").slice(i % 30, (i % 30) + 2), 16) || 60, h = 50 + n * 1.5; box(18 + i * 29.4, 470 - h / 2, 14, h, 7); x.fill(); }
  g = x.createLinearGradient(0, 560, 0, 762); g.addColorStop(0, "rgba(18,12,30,0)"); g.addColorStop(1, "#120c1e"); x.fillStyle = g; x.fillRect(0, 560, W, 204); x.restore();
  x.save(); x.globalCompositeOperation = "destination-out"; box(W / 2 - 110, 48, 220, 40, 20); x.fill(); x.restore();
  if (logo) { const w = 270, h = (w * logo.height) / logo.width; x.drawImage(logo, (W - w) / 2, 128, w, h); }
  const r = 235, cy = 560; x.fillStyle = "#120c1e"; x.beginPath(); x.arc(W / 2, cy, r + 26, 0, 7); x.fill(); x.strokeStyle = a; x.lineWidth = 10; x.beginPath(); x.arc(W / 2, cy, r + 13, 0, 7); x.stroke();
  x.save(); x.beginPath(); x.arc(W / 2, cy, r, 0, 7); x.clip(); if (photo) { const s = Math.max((2 * r) / photo.width, (2 * r) / photo.height); x.drawImage(photo, W / 2 - (photo.width * s) / 2, cy - (photo.height * s) / 2, photo.width * s, photo.height * s); } else { g = x.createLinearGradient(W / 2 - r, cy - r, W / 2 + r, cy + r); g.addColorStop(0, "#a855f7"); g.addColorStop(1, "#2dd4bf"); x.fillStyle = g; x.fillRect(W / 2 - r, cy - r, 2 * r, 2 * r); text(p.name.trim()[0]?.toUpperCase() ?? "?", cy + 82, 230, 800, "#130b22"); } x.restore();
  text(p.name, 948, 100, 800, "#ffffff"); const under = p.handle ? `@${p.handle.replace(/^@/, "")}` : p.tags.slice(0, 3).join("  ·  "); if (under) text(under, 1018, 44, 500, "#cbc3da");
  g = x.createLinearGradient(80, 0, W - 80, 0); g.addColorStop(0, a); g.addColorStop(1, ink === "#ffffff" ? b : a); x.fillStyle = g; box(80, 1076, W - 160, 176, 44); x.fill(); text(title, 1198, 108, 800, ink, W - 260);
  const extra = p.badges.filter((k) => k !== "verified" && label(k).toUpperCase() !== title.toUpperCase()).sort((m, n) => Number(n.startsWith("country-")) - Number(m.startsWith("country-"))).slice(0, 3).map(label).join("  ·  "); if (extra) text(extra, 1330, 38, 600, "#e7e0f2");
  x.strokeStyle = "rgba(255,255,255,.16)"; x.lineWidth = 2; x.beginPath(); x.moveTo(80, 1390); x.lineTo(W - 80, 1390); x.stroke();
  const pair = (t: string, v: string, l: number, al: CanvasTextAlign) => { x.textAlign = al; x.fillStyle = "#a99fbd"; x.font = `500 32px ${face}`; x.fillText(t, l, 1450); x.fillStyle = "#ffffff"; x.font = `700 42px ${face}`; x.fillText(v, l, 1502); };
  pair("On Musi since", new Date(p.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" }), 80, "left"); pair("Pass number", p.id.slice(0, 8).toUpperCase(), W - 80, "right"); text("To check this pass is real, look them up in Musi.", 1582, 30, 500, "#a99fbd");
}
export default function Pass() {
  const [p, setP] = useState<P | null>(), [pick, setPick] = useState(""), [note, setNote] = useState(""), [ready, setReady] = useState(false), canvas = useRef<HTMLCanvasElement>(null), kinds = p ? mine(p) : [], kind = kinds.find((k) => k[0] === pick) ?? kinds[0];
  useEffect(() => { (async () => { const id = (await db!.auth.getSession()).data.session?.user.id; if (!id) return setP(null); const { data, error } = await db!.from("profiles").select("id,name,handle,avatar,role,official,tags,badges,plus,created_at").eq("id", id).maybeSingle(); if (error) setNote(error.message); setP((data as P | null) && { ...(data as P), tags: data!.tags ?? [], badges: data!.badges ?? [] }); })(); }, []);
  useEffect(() => { if (p && kind && canvas.current) { setReady(false); draw(canvas.current, p, kind).then(() => setReady(true)).catch(() => setNote("Your pass didn’t draw. Close Musi and open it again.")); } }, [p, kind]);
  if (p === undefined) return <p role="status">{note || "Loading…"}</p>; if (!p || !kind) return <p>{note || <>Sign in to get your pass. <Link href="/login" className="underline">Sign in</Link></>}</p>;
  const name = `Musi pass ${p.name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim()}`.trim() + ".png", file = () => new Promise<Blob>((ok, no) => canvas.current!.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png"));
  const save = async () => { try { const b = await file(), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); setNote("Saved. Look in your Downloads or Photos."); } catch { setNote("That didn’t save. Try again."); } };
  const share = async () => { try { await navigator.share({ files: [new File([await file()], name, { type: "image/png" })], title: "My Musi pass" }); } catch (e) { if ((e as Error).name !== "AbortError") setNote("Sharing didn’t open. Use Save instead."); } };
  const can = typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File([], "a.png", { type: "image/png" })] });
  return <div className="grid items-start gap-8 md:grid-cols-[minmax(0,380px)_1fr]"><canvas ref={canvas} role="img" aria-label={`Musi pass for ${p.name}, ${kind[1]}`} width={W} height={H} className="mx-auto w-full max-w-[380px] drop-shadow-2xl" />
    <div className="space-y-5"><h2 className="text-2xl font-bold">Your Musi pass</h2><p className="text-slate-300">It’s made from your profile. Change your name or picture there and your pass changes too. Staff, partner and other badges come from the Musi team.</p>{kinds.length > 1 && <div role="group" aria-label="Which pass" className="flex flex-wrap gap-2">{kinds.map((k) => <button key={k[0]} aria-pressed={k === kind} onClick={() => setPick(k[0])} className={`chip !px-5 !py-2.5 ${k === kind ? "!bg-purple font-semibold" : ""}`}>{k[0] === "ultra" ? "ULTRA" : k[0] === "vip" ? "VIP" : k[0] === "musivision-council" ? "Council" : k[0][0].toUpperCase() + k[0].slice(1)}</button>)}</div>}
      <div className="flex flex-wrap gap-3"><button disabled={!ready} className={`${main} flex items-center gap-2`} onClick={save}><Download size={18} />Save to this device</button>{can && <button disabled={!ready} className="chip !px-6 !py-2.5" onClick={share}><Share2 size={18} />Share</button>}</div><p role="status" className="font-semibold text-purple empty:hidden">{note}</p></div></div>;
}
