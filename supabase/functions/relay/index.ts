// Hands out short-lived passes for the video relay, so people in lives and calls never see each other's internet address.
// The founder saves the Cloudflare TURN key in the admin panel. It's checked first, locked in the vault, and never sent back.
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
type Ice = { urls: string | string[]; username?: string; credential?: string };
async function passes(id: string, token: string, ttl: number, who: string): Promise<Ice[]> {
  const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ ttl, customIdentifier: who }), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(String(r.status)); const got = (await r.json()).iceServers, list: Ice[] = Array.isArray(got) ? got : [got];
  // Only relays, and not port 53, which browsers block.
  const out = list.filter((s) => s?.username && s.credential).map((s) => ({ ...s, urls: [s.urls].flat().filter((u) => /^turns?:/.test(u) && !/:53(\?|$)/.test(u)) })).filter((s) => s.urls.length); if (!out.length) throw new Error("empty"); return out;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, ""), db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), { data: { user } } = await db.auth.getUser(token); if (!user) return reply(401, { error: "Sign in first." });
  const { setkey, off } = await req.json().catch(() => ({}));
  if (setkey !== undefined || off) {
    const { data: me } = await db.from("profiles").select("role,banned_until").eq("id", user.id).maybeSingle(); if (me?.role !== "founder" || (me.banned_until && new Date(me.banned_until) > new Date())) return reply(200, { error: "Only the founder can change this." });
    if (off) { const { error } = await db.rpc("relay_key", { fresh: "off" }); return reply(200, error ? { error: "That didn't save. Try again." } : { ok: true }); }
    const id = String(setkey?.id ?? "").trim(), key = String(setkey?.token ?? "").trim(); if (!/^[A-Za-z0-9_-]{16,80}$/.test(id) || !/^[A-Za-z0-9_-]{20,300}$/.test(key)) return reply(200, { error: "Those don't look right. Copy both again: the Turn Token ID, and the API token shown when you made it." });
    try { await passes(id, key, 60, "check"); } catch (e) { const s = (e as Error).message; console.error("Relay check:", s); return reply(200, { error: /^4/.test(s) ? "Cloudflare refused them. Check you copied both, then try again." : "Couldn't reach Cloudflare. Try again in a minute." }); }
    const { error } = await db.rpc("relay_key", { fresh: JSON.stringify({ id, key }) }); return reply(200, error ? { error: "That didn't save. Try again." } : { ok: true });
  }
  const { data: saved } = await db.rpc("relay_key"); if (!saved) return reply(200, { off: true });
  const { data: ok } = await db.rpc("relay_ok", { who: user.id }); if (!ok) return reply(200, { error: "Join a live or a call first." });
  try { const { id, key } = JSON.parse(saved); return reply(200, { iceServers: await passes(id, key, 21600, user.id) }); } catch (e) { console.error("Relay:", (e as Error).message); return reply(200, { error: "The safe connection isn't working right now. Try again in a minute." }); }
});
