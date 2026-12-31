"use client";
import { useEffect, useState } from "react";
export default function BugLog() {
  const [log, setLog] = useState<string[]>([]), [note, setNote] = useState("");
  useEffect(() => { try { setLog(JSON.parse(localStorage.getItem("musi-bugs") || "[]")); } catch {} }, []);
  return (
    <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Bug log (this device)</h2>
      {log.length ? log.map((l) => <p key={l} className="break-all text-xs text-slate-300">{l}</p>) : <p className="text-slate-400">No errors recorded.</p>}
      <div className="flex gap-2">
        <button className="chip" disabled={!log.length} onClick={() => navigator.clipboard.writeText(`Please fix these Musi errors:\n${log.join("\n")}`).then(() => setNote("Copied."), () => setNote("Couldn’t copy."))}>Copy for Claude</button>
        <button className="chip" onClick={() => { try { localStorage.removeItem("musi-bugs"); } catch {} setLog([]); }}>Clear</button>
        <span className="text-purple">{note}</span>
      </div>
    </section>
  );
}
