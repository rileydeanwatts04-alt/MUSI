// Real places for Musi's map, from OpenStreetMap. The map asks for squares of the world, never for where someone is standing,
// and each square is kept here for two weeks so OpenStreetMap's helpers aren't asked for the same thing twice.
import { createClient } from "npm:@supabase/supabase-js@2";
import { ask, SETS, tidy, type Place, type SetName } from "./sort.ts";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
// Both let apps use them for free and ask to be told who's calling.
const HELPERS = ["https://ovp.dresel.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"], FRESH = 14 * 864e5;
async function fetchTile(set: SetName, x: number, y: number): Promise<Place[] | null> {
  for (const [i, h] of HELPERS.entries()) try {
    const r = await fetch(h, { method: "POST", body: new URLSearchParams({ data: ask(set, x, y) }), headers: { "User-Agent": "Musi/10.1 (musisupport@gmail.com)", Accept: "application/json" }, signal: AbortSignal.timeout(i ? 25000 : 20000) }); if (!r.ok) { console.error("places", new URL(h).hostname, r.status); await r.body?.cancel(); continue; }
    const j = await r.json(); if (!Array.isArray(j.elements) || (j.remark && /error|timed out/i.test(j.remark))) { console.error("places", new URL(h).hostname, String(j.remark).slice(0, 120)); continue; } return tidy(j.elements);
  } catch (e) { console.error("places", new URL(h).hostname, (e as Error).name); }
  return null;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), body = await req.json().catch(() => ({})), set = body.set as SetName;
  const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer /, "")); if (!user) return reply(200, { error: "Sign in to see places." });
  if (!Object.hasOwn(SETS, set) || !Array.isArray(body.tiles)) return reply(200, { error: "That part of the map didn't make sense." }); const top = 2 ** SETS[set];
  const want = [...new Set((body.tiles as unknown[]).slice(0, 4).map(String))].map((k) => /^(\d{1,5})\/(\d{1,5})$/.exec(k)).flatMap((m) => (m && +m[1] < top && +m[2] < top ? [[+m[1], +m[2]] as const] : [])), key = (x: number, y: number) => `${set}/${x}/${y}`;
  const { data: had } = await db.from("place_tiles").select("id,at,list").in("id", want.map(([x, y]) => key(x, y))), tiles: Record<string, Place[]> = {}, missing: string[] = [], old: (readonly [number, number])[] = [], none: (readonly [number, number])[] = [];
  for (const w of want) { const h = had?.find((r) => r.id === key(...w)); if (h) tiles[w.join("/")] = h.list; if (!h) none.push(w); else if (Date.now() - +new Date(h.at) > FRESH) old.push(w); }
  const todo = [...none, ...old]; let may = 0; if (todo.length) { const { data } = await db.rpc("place_ask", { who: user.id, n: todo.length }); may = Number(data) || 0; }
  const get = async (w: readonly [number, number]) => { const list = await fetchTile(set, ...w); if (list) { tiles[w.join("/")] = list; const { error } = await db.from("place_tiles").upsert({ id: key(...w), at: new Date().toISOString(), list }); if (error) console.error("places save", error.message); } return !!list; };
  // Anything we already have goes out straight away. Old squares are freshened quietly afterwards.
  await Promise.all(none.map(async (w, i) => { if (i >= may || !(await get(w))) missing.push(w.join("/")); }));
  const later = old.slice(0, Math.max(0, may - none.length)); if (later.length) { const job = Promise.all(later.map(get)); (globalThis as unknown as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(job); }
  return reply(200, { tiles, missing, busy: none.length > may });
});
