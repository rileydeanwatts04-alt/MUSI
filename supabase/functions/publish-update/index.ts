// Sends the newest Musi from the project's own GitHub releases to everyone's app. It takes no instructions from the caller: it only ever publishes the file on that one release page, and only if it is newer.
const API = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FROM = "https://github.com/rileydeanwatts04-alt/MUSI/releases/latest/download/update.musi";
const head = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const say = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method !== "POST") return say({ error: "POST only" }, 405);
  try {
    const r = await fetch(FROM, { signal: AbortSignal.timeout(60000) }); if (!r.ok) { await r.body?.cancel(); return say({ error: `GitHub said ${r.status}` }, 502); }
    const file = new Uint8Array(await r.arrayBuffer()); if (file.length > 50 * 1048576) return say({ error: "Too big" }, 400);
    const pack = JSON.parse(await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
    const { app, version, build } = pack;
    if (app !== "musi" || !/^\d+\.\d+(\.\d+)?$/.test(version) || !Number.isSafeInteger(build) || !pack.files?.["home/index.html"]) return say({ error: "That isn't a Musi update" }, 400);
    const cur = await fetch(`${API}/rest/v1/app_config?key=eq.release&select=value`, { headers: head }); if (!cur.ok) throw new Error(`config ${cur.status}`);
    const old = (await cur.json())[0]?.value; if (old && JSON.parse(old).build >= build) return say({ ok: true, version: JSON.parse(old).version, note: "Already up to date" });
    const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", file)), (b) => b.toString(16).padStart(2, "0")).join("");
    const up = await fetch(`${API}/storage/v1/object/updates/${build}.musi`, { method: "POST", headers: { ...head, "Content-Type": "application/octet-stream", "x-upsert": "true" }, body: file }); if (!up.ok) throw new Error(`storage ${up.status}`); await up.body?.cancel();
    const rows = [{ key: "release", value: JSON.stringify({ version, build, file: `${build}.musi`, sha256 }) }, ...(old ? [{ key: "release_previous", value: old }] : [])];
    const set = await fetch(`${API}/rest/v1/app_config`, { method: "POST", headers: { ...head, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(rows) }); if (!set.ok) throw new Error(`save ${set.status}`); await set.body?.cancel();
    console.log("published", version, build); return say({ ok: true, version, build, note: "Published" });
  } catch (e) { console.error("publish", (e as Error).message); return say({ error: (e as Error).message }, 500); }
});
