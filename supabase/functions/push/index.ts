// Sends one alert to a member's phones. Called by the database with only the alert's id, and each alert can only ever be sent once.
// The signing keys are made here the first time and locked in the vault. Only the public half is ever given out.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
let keys: { publicKey: string; privateKey: string } | null = null;
async function getKeys() {
  if (keys) return keys;
  let { data, error } = await db.rpc("push_keys");
  if (!error && !data) ({ data, error } = await db.rpc("push_keys", { fresh: JSON.stringify(webpush.generateVAPIDKeys()) }));
  if (error || !data) throw new Error("No keys");
  return (keys = JSON.parse(data));
}
type Sub = { id: string; endpoint: string; p256dh: string; auth: string };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { id, ask } = await req.json().catch(() => ({})), k = await getKeys();
    if (ask === "key") return reply(200, { key: k!.publicKey });
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return reply(400, { error: "Nothing to send" });
    const { data: a, error } = await db.rpc("push_take", { i: id });
    if (error) throw error;
    if (!a) return reply(200, { sent: 0 });
    const words = JSON.stringify({ title: a.title, body: a.body, link: a.link, tag: a.tag, kind: a.kind }), call = a.kind === "calls", dead: string[] = [];
    // A call is only worth showing while it's ringing. Everything else waits a day for a phone that's switched off.
    const how = { vapidDetails: { subject: "mailto:musisupport@gmail.com", publicKey: k!.publicKey, privateKey: k!.privateKey }, TTL: call ? 40 : 86400, urgency: call || a.kind === "chats" ? "high" as const : "normal" as const, timeout: 10000 };
    const done = await Promise.all((a.subs as Sub[]).map(async (s) => {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, words, how); return true; }
      catch (e) { const code = (e as { statusCode?: number }).statusCode ?? 0; if (code === 404 || code === 410) dead.push(s.id); console.error("Push:", code, new URL(s.endpoint).host, code ? "" : (e as Error).message); return false; }
    }));
    if (dead.length) await db.rpc("push_dead", { ids: dead });
    return reply(200, { sent: done.filter(Boolean).length, gone: dead.length });
  } catch (e) { console.error("Push:", (e as Error).message); return reply(500, { error: "That didn't send" }); }
});
