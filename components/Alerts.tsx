"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, X } from "lucide-react";
import { KINDS, offHere, refresh, setOffHere, shell, standing, subscribed, turnOff, turnOn, way, type Way } from "@/lib/alerts";
import { db } from "@/lib/supabase";
type New = { now: string; list: { id: string; kind: string; title: string; body: string; link: string }[] };
const LATER = "musi-alerts-later", GET = "https://rileydeanwatts04-alt.github.io/MUSI/";
// Runs quietly for everyone signed in: shows pop-ups on computers, opens the right page when one's pressed, and offers alerts once on phones.
export default function Alerts() {
  const router = useRouter(), [ask, setAsk] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    const go = (l: unknown) => { if (typeof l === "string" && /^\/[a-z?=&0-9-]{1,120}$/.test(l)) router.push(l); }, own = (e: Event) => go((e as CustomEvent).detail), word = (e: MessageEvent) => go((e.data as { go?: string } | null)?.go);
    addEventListener("musi-go", own); navigator.serviceWorker?.addEventListener("message", word); return () => { removeEventListener("musi-go", own); navigator.serviceWorker?.removeEventListener("message", word); };
  }, [router]);
  useEffect(() => {
    let live = true, t: ReturnType<typeof setTimeout>, after: string | null = null;
    const look = async () => { const { data } = await db!.rpc("alert_new", { after_: after }); if (!live) return; const d = data as New | null; if (d) { const fresh = d.list; after = d.now; if (!offHere() && !document.hasFocus()) for (const a of fresh) await shell({ title: a.title, body: a.body, link: a.link }); } t = setTimeout(look, 12000); };
    way().then(async (w) => { if (!live) return; if (w === "computer") return look(); if (w !== "push") return; if (await subscribed()) return refresh(); if (offHere()) return;
      // One thing at a time: the home screen tip comes first.
      const due = () => { try { return localStorage.getItem("musi-terms") === "1" && Date.now() - Number(localStorage.getItem(LATER) || 0) > 14 * 864e5 && (standing() || !!localStorage.getItem("musi-home-later")); } catch { return false; } }, wait = () => { if (!live) return; if (due() && !document.querySelector("[role=dialog],[role=alertdialog]")) setAsk(true); else t = setTimeout(wait, 5000); }; t = setTimeout(wait, 6000); });
    return () => { live = false; clearTimeout(t); };
  }, []);
  if (!ask) return null;
  const later = () => { try { localStorage.setItem(LATER, String(Date.now())); } catch {} setAsk(false); };
  return <section aria-label="Turn on alerts" className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[86] mx-auto flex max-w-md items-start gap-3 rounded-[24px] border border-purple/50 bg-[#1d1730] p-4 shadow-2xl"><BellRing size={34} className="shrink-0 text-purple" />
    <div className="min-w-0 flex-1 space-y-2"><b className="block text-base">Know when someone messages you</b><p className="text-slate-200">Get alerts on your phone, even when Musi’s closed.</p><button disabled={busy} className="rounded-full bg-purple px-5 py-2 font-semibold disabled:opacity-50" onClick={async () => { setBusy(true); const r = await turnOn(); setBusy(false); if (r === "on" || !r) later(); else setNote(r); }}>Turn on alerts</button><p role="status" className="text-sm text-slate-300 empty:hidden">{note}</p></div><button aria-label="Not now" className="p-1 text-slate-400" onClick={later}><X size={20} /></button></section>;
}
// In Settings on every version.
export function AlertSettings() {
  const [w, setW] = useState<Way | "">(""), [on, setOn] = useState(false), [stay, setStay] = useState(true), [off, setOff] = useState<string[] | null>(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const k = await way(); setW(k); setOn(!offHere() && (k === "computer" || (k === "push" && (await subscribed())))); if (k === "computer") setStay(!!(await shell())?.stay); const { data } = await db!.rpc("alert_mine"); if (data) setOff((data as { off: string[] }).off); }, []);
  useEffect(() => { if (db) load(); }, [load]); if (!w || w === "none" || !off) return null;
  const flip = async (v: boolean) => { setBusy(true); setOn(v); setNote(""); if (w === "computer") setOffHere(!v); else if (v) { const r = await turnOn(); if (r !== "on") setNote(r || "Your phone didn’t allow alerts."); } else await turnOff(); await load(); setBusy(false); };
  const kind = async (k: string, v: boolean) => { const was = off, next = v ? off.filter((x) => x !== k) : [...off, k]; setOff(next); const { error } = await db!.rpc("alert_set", { off_: next }); if (error) { setOff(was); setNote("That didn’t save. Try again."); } };
  return <section className="glass space-y-4 p-4"><h2 className="flex items-center gap-2 font-semibold"><BellRing className="text-purple" />Alerts outside Musi</h2>
    {w === "old" ? <><p>Your Musi app is too old to show alerts. Download it once more and they’ll work. Everything in your account stays the same.</p><a href={GET} target="_blank" rel="noopener noreferrer" className="chip w-fit !bg-purple !px-5 !py-2.5">Get the new app</a></> : w === "home" ? <p>To get alerts on an iPhone, tap <b>Share</b>, then <b>Add to Home Screen</b>. Open Musi from there, sign in, and come back to this page.</p> : w === "blocked" ? <p>Your phone has alerts blocked for Musi. Allow notifications for Musi in your phone or browser settings, then open this page again.</p>
      : <label className="flex items-center gap-3"><input type="checkbox" disabled={busy} checked={on} onChange={(e) => flip(e.target.checked)} className="h-5 w-5" />{w === "computer" ? "Show alerts on this computer" : "Send alerts to this phone, even when Musi’s closed"}</label>}
    {w === "computer" && on && <label className="flex items-center gap-3"><input type="checkbox" checked={stay} onChange={async (e) => { const v = e.target.checked; setStay(v); const r = await shell({ stay: v }); if (r) setStay(r.stay); }} className="h-5 w-5" />Keep Musi running when I close the window, so alerts still arrive</label>}
    {on && <><div className="grid gap-2 sm:grid-cols-2">{KINDS.map(([k, n, what]) => <label key={k} className="flex items-center gap-3 rounded-2xl bg-line/50 px-4 py-3"><input type="checkbox" checked={!off.includes(k)} onChange={(e) => kind(k, e.target.checked)} className="h-5 w-5 shrink-0" /><span><b className="block">{n}</b><span className="text-sm text-slate-400">{what}</span></span></label>)}</div><button className="chip !px-5 !py-2.5" disabled={busy} onClick={async () => { setBusy(true); if (w === "computer") { const r = await shell({ title: "Musi", body: "Alerts are working. This is what they look like.", link: "/notifications" }); setNote(r?.shown ? "Sent. Look in the corner of your screen." : "Your computer didn’t show it. Check notifications are allowed for Musi."); } else { const { error } = await db!.rpc("alert_test"); setNote(error ? error.message : "Sent. It should arrive in a few seconds."); } setBusy(false); }}>Send me a test alert</button></>}
    <p role="status" className="text-purple empty:hidden">{note}</p><p className="text-sm text-slate-400">Chat alerts only say who it’s from, never what they wrote.</p></section>;
}
