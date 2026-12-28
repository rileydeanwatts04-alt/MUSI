"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PATCHES } from "@/lib/patches";

// Shows a notice after an update and records errors for the admin page.
export default function Updates() {
  const [show, setShow] = useState(false), latest = PATCHES[0].version;
  useEffect(() => {
    try { setShow(localStorage.getItem("musi-seen") !== latest); } catch {}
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
  if (!show) return null;
  const close = () => { try { localStorage.setItem("musi-seen", latest); } catch {} setShow(false); };
  return (
    <div role="status" className="glass fixed bottom-4 right-4 z-50 flex items-center gap-3 p-3">
      <span>Musi {latest} is here</span>
      <Link href="/patch-notes" onClick={close} className="chip !bg-purple">See what’s new</Link>
      <button aria-label="Dismiss" onClick={close}>✕</button>
    </div>
  );
}
