// Checks someone is 18 or over with Stripe Identity (ID and a selfie). Musi keeps the date of birth and nothing else, then asks Stripe to wipe the rest.
// deno-lint-ignore no-explicit-any
type Any = any;
const URL_ = Deno.env.get("SUPABASE_URL") ?? "", SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (body: Any, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
class Say extends Error {}
const rest = async (method: string, path: string, body?: Any): Promise<Any> => { const r = await fetch(`${URL_}/rest/v1/${path}`, { method, headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }), t = await r.text(); if (!r.ok) throw new Error(`Database: ${t.slice(0, 200)}`); return t ? JSON.parse(t) : null; };
const stripe = async (key: string, method: string, path: string, form: Record<string, string> = {}): Promise<Any> => { const q = new URLSearchParams(form).toString(), get = method === "GET", r = await fetch(`https://api.stripe.com/v1/identity/${path}${get && q ? `?${q}` : ""}`, { method, headers: { Authorization: `Bearer ${key}`, "Stripe-Version": "2024-06-20", "Content-Type": "application/x-www-form-urlencoded" }, body: get ? undefined : q }), d = await r.json(); if (!r.ok) { const e = new Error(d.error?.message ?? "Stripe error") as Any; e.status = r.status; throw e; } return d; };
export async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method === "GET") return new Response("All done. You can close this page and go back to Musi.", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  try {
    const who = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: SERVICE, Authorization: req.headers.get("Authorization") ?? "" } }); if (!who.ok) return reply({ error: "Sign in first." }, 401);
    const user = await who.json(), b = await req.json().catch(() => ({}));
    if (b.setkey !== undefined) {
      const [me] = await rest("GET", `profiles?id=eq.${user.id}&select=role,banned_until`); if (me?.role !== "founder" || (me.banned_until && new Date(me.banned_until) > new Date())) throw new Say("Only the founder can do this.");
      const k = String(b.setkey).trim(); if (!/^rk_live_\w{20,}$/.test(k)) throw new Say("That isn’t a live restricted key. It should start with rk_live_.");
      try { await stripe(k, "GET", "verification_sessions", { limit: "1" }); await stripe(k, "GET", "verification_reports", { limit: "1" }); } catch { throw new Say("Stripe said no to that key. Check Identity is switched on and the key has all three permissions."); }
      await rest("POST", "rpc/duet_key", { fresh: k }); return reply({ ok: true });
    }
    const key = await rest("POST", "rpc/duet_key", {}); if (!key) throw new Say("The ID check isn’t connected yet.");
    if (b.do === "check") {
      const [c] = await rest("GET", `duet_checks?member=eq.${user.id}&select=status,session`); if (!c || c.status !== "asked" || !c.session) return reply({ status: c?.status ?? "none" });
      const s = await stripe(key, "GET", `verification_sessions/${c.session}`, { "expand[0]": "verified_outputs.dob" }); if (s.metadata?.member !== user.id) throw new Error("wrong member");
      const put = (to_: string, dob: string | null = null) => rest("POST", "rpc/duet_check_put", { m: user.id, s: c.session, to_, dob });
      if (s.status === "verified") { const d = s.verified_outputs?.dob; if (!d?.year || !d?.month || !d?.day) { await put("failed"); return reply({ status: "failed" }); } await put("ok", `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`); await stripe(key, "POST", `verification_sessions/${c.session}/redact`).catch((e) => console.error("agecheck: redact", c.session, e.message)); }
      else if (s.status === "canceled") await put("failed");
      else if (s.status === "requires_input" && s.last_error) return reply({ status: "asked", why: "The check didn’t go through. Open it again and use a clear photo in good light." });
      else return reply({ status: "asked", busy: s.status === "processing" });
      const [n] = await rest("GET", `duet_checks?member=eq.${user.id}&select=status`); return reply({ status: n.status });
    }
    if (b.agree !== true) throw new Say("Tick the box to agree first.");
    const may = await rest("POST", "rpc/duet_check_may", { m: user.id }); if (may.no) throw new Say(may.no);
    // A check that's already open is used again, so nobody pays for the same person twice.
    if (may.session) { const s = await stripe(key, "GET", `verification_sessions/${may.session}`); if (s.status === "requires_input" && s.url) return reply({ url: s.url }); if (s.status !== "canceled") return reply({ status: "asked" }); }
    const s = await stripe(key, "POST", "verification_sessions", { type: "document", "options[document][require_matching_selfie]": "true", "metadata[musi]": "duet", "metadata[member]": user.id, return_url: `${URL_}/functions/v1/agecheck` });
    await rest("POST", "rpc/duet_check_put", { m: user.id, s: s.id, to_: "asked" }); return reply({ url: s.url });
  } catch (e) { if (e instanceof Say) return reply({ error: e.message }); console.error("agecheck:", (e as Error).message); return reply({ error: "The ID check isn’t working right now. Try again in a minute." }); }
}
if (import.meta.main) Deno.serve(handle);
