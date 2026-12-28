"use client";
import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { db } from "@/lib/supabase";

// The database decides whether a ticket is valid, and marks it used.
export default function Scan() {
  const video = useRef<HTMLVideoElement>(null), [on, setOn] = useState(false), [result, setResult] = useState(""), [typed, setTyped] = useState("");
  const busy = useRef(false), last = useRef("");
  const check = async (code: string) => {
    if (!db || busy.current) return; busy.current = true;
    const { data, error } = await db.rpc("check_in", { ticket: code.trim() });
    setResult(error ? "Couldn’t check. Sign in and check your connection." : String(data)); busy.current = false;
  };
  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | undefined, frame = 0, live = true;
    const canvas = document.createElement("canvas");
    const tick = () => {
      const v = video.current;
      if (v && v.videoWidth) {
        canvas.width = v.videoWidth; canvas.height = v.videoHeight; const c = canvas.getContext("2d", { willReadFrequently: true })!; c.drawImage(v, 0, 0);
        const hit = jsQR(c.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
        if (hit?.data && hit.data !== last.current) { last.current = hit.data; check(hit.data); }
      }
      frame = requestAnimationFrame(tick);
    };
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((s) => { if (!live) return s.getTracks().forEach((t) => t.stop()); stream = s; video.current!.srcObject = s; video.current!.play(); tick(); }).catch(() => { setResult("Allow camera access, or type the code."); setOn(false); });
    return () => { live = false; cancelAnimationFrame(frame); stream?.getTracks().forEach((t) => t.stop()); };
  }, [on]);
  return (
    <main className="mx-auto max-w-md space-y-3 p-6 text-center"><h1 className="text-3xl font-bold">Ticket scanner</h1><p className="text-slate-400">Only works for your own gigs.</p>
      <video ref={video} playsInline muted className={`w-full rounded-2xl ${on ? "" : "hidden"}`} />
      <button className="chip mx-auto !bg-purple" onClick={() => { last.current = ""; setResult(""); setOn(!on); }}>{on ? "Stop camera" : "Start camera"}</button>
      <p role="status" className={`rounded-xl p-4 text-xl font-bold ${result.startsWith("OK") ? "bg-green-700" : result ? "bg-red-800" : ""}`}>{result}</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); check(typed); }}><input aria-label="Full ticket code" placeholder="Or paste the full code" value={typed} onChange={(e) => setTyped(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-line px-3 py-2" /><button className="chip">Check</button></form>
    </main>
  );
}
