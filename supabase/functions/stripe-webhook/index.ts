// Stripe calls this when something happens to a membership. Every message is checked against the signing secret first.
import { type Any, loadKey, rest, save } from "./stripe.ts";
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
export async function genuine(raw: string, header: string, secret: string, now = Date.now()) {
  const parts = header.split(",").map((p) => p.trim().split("=")), t = parts.find(([k]) => k === "t")?.[1] ?? "", signs = parts.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300 || !signs.length) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const want = hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${raw}`))); return signs.some((s) => same(s, want));
}
export async function handle(req: Request): Promise<Response> {
  if (req.method !== "POST") return new Response("Musi", { status: 405 });
  const raw = await req.text();
  try {
    const secret = await rest("POST", "rpc/hook_secret", {});
    if (!secret || !(await genuine(raw, req.headers.get("stripe-signature") ?? "", secret))) return new Response("Bad signature", { status: 400 });
    const event = JSON.parse(raw), o = event.data.object as Any;
    // A donation, not a membership.
    if (o.metadata?.musi === "donation") { if (event.type.startsWith("checkout.session.") && o.payment_status === "paid" && o.currency === "gbp") await rest("POST", "rpc/donation_paid", { sid: o.id, got: o.amount_total, live_: o.livemode }); return new Response("ok"); }
    // Merch. The merch function sends it to the printer a few minutes later.
    if (o.metadata?.musi === "merch") { if (event.type.startsWith("checkout.session.") && o.payment_status === "paid" && o.currency === "gbp") { const d = o.shipping_details ?? o.collected_information?.shipping_details; await rest("POST", "rpc/merch_paid", { sid: o.id, got: o.amount_total, live_: o.livemode, name_: d?.name ?? "", address_: d?.address ?? null, email_: o.customer_details?.email ?? "" }); } return new Response("ok"); }
    const sub = event.type.startsWith("customer.subscription.") ? o.id : o.subscription ?? o.parent?.subscription_details?.subscription, id = typeof sub === "string" ? sub : sub?.id;
    if (!id) return new Response("ok");
    await loadKey(); await save(id);
    if (event.type === "invoice.paid") await rest("POST", "rpc/record_payment", { inv: o.id, sub: id, ok: true, pence: o.amount_paid });
    if (event.type === "invoice.payment_failed" && o.billing_reason !== "subscription_create") await rest("POST", "rpc/record_payment", { inv: o.id, sub: id, ok: false, pence: o.amount_due });
    return new Response("ok");
  } catch (e) { console.error("webhook:", (e as Error).message); return new Response("Try again", { status: 500 }); } // Stripe tries again for up to three days.
}
if (import.meta.main) Deno.serve(handle);
