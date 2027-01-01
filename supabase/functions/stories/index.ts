// Clears out stories that have ended, and their videos. It only ever touches stories that are already over, so anyone calling it changes nothing.
const URL_ = Deno.env.get("SUPABASE_URL") ?? "", KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", head = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const rpc = async (n: string, b: object) => { const r = await fetch(`${URL_}/rest/v1/rpc/${n}`, { method: "POST", headers: head, body: JSON.stringify(b) }), t = await r.text(); if (!r.ok) throw new Error(t.slice(0, 200)); return t ? JSON.parse(t) : null; };
Deno.serve(async () => {
  try {
    const old: { id: string; video: string }[] = await rpc("story_old", {}), films = old.map((s) => s.video).filter(Boolean); let keep = false;
    if (films.length) { const r = await fetch(`${URL_}/storage/v1/object/videos`, { method: "DELETE", headers: head, body: JSON.stringify({ prefixes: films }) }); keep = !r.ok; await r.body?.cancel(); }
    const ids = old.filter((s) => !keep || !s.video).map((s) => s.id); if (ids.length) await rpc("story_gone", { ids }); return new Response(JSON.stringify({ ok: true, cleared: ids.length }), { headers: { "Content-Type": "application/json" } });
  } catch (e) { console.error("stories:", (e as Error).message); return new Response('{"ok":false}', { status: 500 }); }
});
