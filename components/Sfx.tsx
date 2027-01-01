"use client";
import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { get, PACKS, phone, put, session, sfx, watchMics, type Kind, type Pack } from "@/lib/sfx";
const words = (e: Element) => `${e.getAttribute("aria-label") ?? ""} ${e.textContent ?? ""}`.trim().slice(0, 60);
// Works out what was pressed. Anything can choose its own sound with data-sfx, or data-sfx="" for none.
function which(el: Element): Kind | "" {
  const own = el.closest("[data-sfx]"); if (own) return own.getAttribute("data-sfx") as Kind; const w = words(el), on = el.getAttribute("aria-pressed");
  if (/^(like|love|hit\b|connect$)/i.test(w)) return on === "true" ? "unlike" : "like"; if (/^(delete|remove|clear|bin|take out|leave|unfollow)/i.test(w)) return "bin"; if (/^(close|cancel|not now|back\b|discover$|←)/i.test(w)) return "back"; if (on !== null || el.getAttribute("role") === "switch") return on === "true" || el.getAttribute("aria-checked") === "true" ? "off" : "on";
  if (/^(send|post$|reply$|share|put it up|follow$|join|add to)/i.test(w) || (el as HTMLButtonElement).type === "submit" && el.closest("form")) return "send"; if (el.tagName === "A") return "go"; return "tap";
}
const GOOD = /^(posted|sent|saved|done|copied|added|shared|thank|it’s in|order in|sealed|announced|connected|pinned|your part|your donation|welcome|got it|yes!|backup restored|gig listed|waved|on sale|all three)/i, BAD = /(didn’t|couldn’t|can’t|wrong|try again|not this time|isn’t|expired|too (big|large|long|short|many)|^choose|^pick a|^it was )/i, WIN = /(it’s a duet|bingo|10\/10|winner|world champion|🎉|you’ve both waved)/i;
export default function Sfx() {
  useEffect(() => {
    if (!phone()) return; watchMics(); let said = "", at = 0;
    const press = (e: MouseEvent) => { const t = e.target as Element | null, el = t?.closest?.("button,a,[role=button],[role=switch],summary,select,input[type=checkbox],input[type=radio],label"); if (!el || (el as HTMLButtonElement).disabled || !e.isTrusted) return; if (el.tagName === "LABEL") { if (!el.querySelector("input[type=file]")) return; return sfx("open"); } if (el.tagName === "INPUT") return sfx((el as HTMLInputElement).type === "radio" ? "pick" : (el as HTMLInputElement).checked ? "on" : "off"); if (el.tagName === "SELECT" || el.tagName === "SUMMARY") return sfx("pick"); const k = which(el); if (k) sfx(k); };
    const picked = (e: Event) => { if ((e.target as Element).tagName === "SELECT") sfx("on"); };
    // Messages that appear on the page say how it went.
    const look = new MutationObserver((l) => { let opened = false, shut = false; for (const m of l) { for (const n of Array.from(m.addedNodes)) if (n instanceof Element && (n.matches("[role=dialog]") || n.querySelector(":scope > [role=dialog]"))) opened = true; for (const n of Array.from(m.removedNodes)) if (n instanceof Element && n.matches("[role=dialog]")) shut = true;
      const box = (m.target instanceof Element ? m.target : m.target.parentElement)?.closest("[role=status],[role=alert],[aria-live]") ?? Array.from(m.addedNodes).find((n): n is Element => n instanceof Element && n.matches("[role=status],[role=alert]")); if (!box || box.hasAttribute("data-quiet")) continue; const w = (box.textContent ?? "").trim(); if (!w || w.length > 160 || /…$/.test(w) || (w === said && Date.now() - at < 4000)) continue; const k: Kind | "" = WIN.test(w) ? "win" : BAD.test(w) ? "no" : GOOD.test(w) ? (/^(posted|shared|it’s in|order in)/i.test(w) ? "post" : "yes") : ""; if (!k) continue; said = w; at = Date.now(); setTimeout(() => sfx(k), 120); return; }
      if (opened) setTimeout(() => sfx("open"), 30); else if (shut) setTimeout(() => sfx("close"), 30); });
    const ding = () => sfx("ding"), story = () => sfx("post"), song = (e: Event) => { const m = e.target as HTMLMediaElement; if (!m.muted) session("auto"); };
    document.addEventListener("click", press, true); document.addEventListener("change", picked, true); document.addEventListener("play", song, true); look.observe(document.body, { childList: true, subtree: true, characterData: true }); addEventListener("musi-ding", ding); addEventListener("musi-story", story);
    return () => { document.removeEventListener("click", press, true); document.removeEventListener("change", picked, true); document.removeEventListener("play", song, true); look.disconnect(); removeEventListener("musi-ding", ding); removeEventListener("musi-story", story); };
  }, []);
  return null;
}
// In Settings, on phones only.
export function SoundSettings() {
  const [s, setS] = useState<ReturnType<typeof get> | null>(null); useEffect(() => { if (phone()) setS({ ...get() }); }, []); if (!s) return null;
  const to = (p: Partial<typeof s>) => { put(p); setS({ ...get() }); }, demo: [string, Kind][] = [["Tap", "tap"], ["Like", "like"], ["Post", "post"], ["Message", "send"], ["Alert", "ding"], ["Win", "win"], ["Oops", "no"]];
  return <section className="glass space-y-4 p-4"><h2 className="flex items-center gap-2 font-semibold"><Volume2 className="text-purple" />Sounds</h2><label className="flex items-center gap-3"><input type="checkbox" data-sfx="" checked={s.on} onChange={(e) => { to({ on: e.target.checked }); if (e.target.checked) sfx("on", true); }} className="h-5 w-5" />Play sounds when I press things</label>
    {s.on && <><div role="group" aria-label="Sound style" data-sfx="" className="flex flex-wrap gap-2">{PACKS.map(([k, n]) => <button key={k} aria-pressed={s.pack === k} onClick={() => { to({ pack: k as Pack }); sfx("tap", true); setTimeout(() => sfx("tap", true), 130); setTimeout(() => sfx("like", true), 280); }} className={`chip !px-5 !py-2.5 ${s.pack === k ? "!bg-purple font-semibold" : ""}`}>{n}</button>)}</div><label className="block">Volume<input type="range" min={0.1} max={1} step={0.1} value={s.vol} onChange={(e) => { to({ vol: Number(e.target.value) }); sfx("tap", true); }} className="mt-2 block w-full accent-purple" /></label><div data-sfx="" className="flex flex-wrap gap-2">{demo.map(([n, k]) => <button key={k} className="chip !px-4 !py-2" onClick={() => sfx(k, true)}>{n}</button>)}</div></>}
    {typeof navigator !== "undefined" && "vibrate" in navigator && <label className="flex items-center gap-3"><input type="checkbox" checked={s.buzz} onChange={(e) => to({ buzz: e.target.checked })} className="h-5 w-5" />Buzz a little too</label>}<p className="text-sm text-slate-400">They stay quiet while music, a call or a recording is going. On iPhone, they follow your silent switch.</p></section>;
}
