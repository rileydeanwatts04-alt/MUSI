"use client";
import { useCallback, useEffect, useState } from "react";
import { PATCHES } from "@/lib/patches";
import type { Release } from "@/lib/version";
import { db } from "@/lib/supabase";

// Founder only: publish an update file so every installed app picks it up.
export default function PublishUpdate() {
  const [now, setNow] = useState<Release | null>(null), [last, setLast] = useState<Release | null>(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const rows = (await db!.from("app_config").select("key,value").in("key", ["release", "release_previous"])).data ?? [], get = (k: string) => { try { return JSON.parse(rows.find((r) => r.key === k)!.value) as Release; } catch { return null; } };
    setNow(get("release")); setLast(get("release_previous"));
  }, []);
  useEffect(() => { load(); }, [load]);
  const point = async (to: Release, from: Release | null) => {
    const rows = [{ key: "release", value: JSON.stringify(to) }, ...(from ? [{ key: "release_previous", value: JSON.stringify(from) }] : [])];
    const { error } = await db!.from("app_config").upsert(rows); if (error) throw new Error(error.message);
  };
  const publish = async (f: File) => {
    setBusy(true); setNote("Checking the file…");
    try {
      let info: { app?: string; version?: string; build?: number } = {};
      try { info = JSON.parse(await new Response(f.stream().pipeThrough(new DecompressionStream("gzip"))).text()); } catch {}
      if (info.app !== "musi" || !info.version || !info.build) throw new Error("That isn’t a Musi update file. It should end in .musi");
      if (now && info.build <= now.build) throw new Error(`Musi ${now.version} is already published, and this file isn’t newer.`);
      if (!confirm(`Send Musi ${info.version} to everyone?`)) return setNote("");
      setNote("Uploading…");
      const bytes = await f.arrayBuffer(), hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
      const file = `${info.build}.musi`, { error } = await db!.storage.from("updates").upload(file, new Blob([bytes], { type: "application/octet-stream" }), { contentType: "application/octet-stream" });
      if (error && !/exists/i.test(error.message)) throw new Error(error.message);
      await point({ version: info.version, build: info.build, file, sha256: hash }, now);
      setNote(`Published! Everyone gets Musi ${info.version} the next time they open the app.`); load();
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <section className="glass space-y-3 p-5"><h2 className="text-lg font-semibold">App updates</h2>
      <p className="text-slate-300">{now ? `Musi ${now.version} is published to every installed app.` : `No update published yet. People have the version they installed.`} You’re using {PATCHES[0].version}.</p>
      <div className="flex flex-wrap gap-2"><label className={`chip cursor-pointer !bg-purple ${busy ? "pointer-events-none opacity-50" : ""}`}>Publish an update file<input type="file" accept=".musi" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) publish(f); }} /></label>
        {last && now && last.build < now.build && <button disabled={busy} className="chip" onClick={async () => { if (!confirm(`Go back to Musi ${last.version} for everyone?`)) return; try { await point(last, null); setNote(`Everyone goes back to ${last.version} next time they open Musi.`); load(); } catch (e) { setNote((e as Error).message); } }}>Undo: go back to {last.version}</button>}</div>
      <p aria-live="polite" className="text-purple empty:hidden">{note}</p>
    </section>
  );
}
