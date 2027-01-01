"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { newer, install } from "@/lib/version";
import { inApp, web } from "@/lib/phone";
import { PATCHES } from "@/lib/patches";

// Shows a notice after an update and records errors for the admin page.
export default function Updates() {
  const [show, setShow] = useState(false), latest = PATCHES[0].version;
  const [fresh, setFresh] = useState(false);
  // Notice when the founder publishes an update while Musi is open.
  useEffect(() => {
    let used = Date.now(), waiting = false, asked = 0;
    const touch = () => { used = Date.now(); };
    const check = () => { if (Date.now() - asked < 60000) return; asked = Date.now(); newer().then((v) => { if (!v) return; let first = false; try { first = web() && performance.now() < 15000 && !!navigator.serviceWorker?.controller && sessionStorage.getItem("musi-tried") !== String(v.build); if (first) sessionStorage.setItem("musi-tried", String(v.build)); } catch {} waiting = true; if (first && !busy()) install(); else setFresh(true); }); };
    // Install by itself after five quiet minutes, but never while someone is making music, live, listening or part-way through typing.
    const busy = () => /^\/(studio|live|scan|sing|play)/.test(location.pathname) || !!document.querySelector('[role=dialog],[data-playing]') || Array.from(document.querySelectorAll("audio,video")).some((m) => !(m as HTMLMediaElement).paused) || Array.from(document.querySelectorAll("textarea,input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=hidden])")).some((x) => (x as HTMLInputElement).value !== (x as HTMLInputElement).getAttribute("value") && !!(x as HTMLInputElement).value && x.matches("textarea,main input[type=text],main input:not([type])"));
    const t = setInterval(check, 600000), quiet = setInterval(() => { if (waiting && Date.now() - used > 300000 && !busy()) install(); }, 20000), events = ["pointerdown", "pointermove", "keydown", "wheel"];
    const none = () => { waiting = false; setFresh(false); }; addEventListener("musi-no-update", none);
    check(); addEventListener("focus", check); events.forEach((e) => addEventListener(e, touch, { passive: true }));
    return () => { clearInterval(t); clearInterval(quiet); removeEventListener("focus", check); removeEventListener("musi-no-update", none); events.forEach((e) => removeEventListener(e, touch)); };
  }, []);
  useEffect(() => {
    try { setShow(!inApp() && localStorage.getItem("musi-seen") !== latest); } catch {}
    const save = (message: string) => {
      try {
        const log: string[] = JSON.parse(localStorage.getItem("musi-bugs") || "[]");
        const line = `v${latest} ${location.pathname}: ${message}`;
        if (!log.includes(line)) localStorage.setItem("musi-bugs", JSON.stringify([line, ...log].slice(0, 30)));
      } catch {}
    };
    const error = (e: ErrorEvent) => save(e.message), rejected = (e: PromiseRejectionEvent) => save(String(e.reason));
    addEventListener("error", error); addEventListener("unhandledrejection", rejected);
    return () => { removeEventListener("error", error); removeEventListener("unhandledrejection", rejected); };
  }, [latest]);
  if (fresh) return <div role="status" className="glass fixed bottom-20 right-4 md:bottom-4 z-50 flex items-center gap-3 p-3"><span>A new version of Musi is ready</span><button className="chip !bg-purple" onClick={install}>Update now</button></div>;
  if (!show) return null;
  const close = () => { try { localStorage.setItem("musi-seen", latest); } catch {} setShow(false); };
  return (
    <div role="status" className="glass fixed bottom-20 right-4 md:bottom-4 z-50 flex items-center gap-3 p-3">
      <span>Musi {latest} is here</span>
      <Link href="/patch-notes" onClick={close} className="chip !bg-purple">See what’s new</Link>
      <button aria-label="Dismiss" onClick={close}>✕</button>
    </div>
  );
}
