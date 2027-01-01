// The Musi shop. Stripe takes the money on its own page, then Prodigi prints and posts. Nothing goes to the printer until Stripe says it's paid.
import { type Any, key, loadKey, rest, SERVICE, stripe, URL_ } from "./stripe.ts";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (body: Any, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const PRINT = "https://api.prodigi.com/v4.0", ART = "https://rileydeanwatts04-alt.github.io/MUSI/merch/";
class Say extends Error {}
export async function prodigi(k: string, method: string, path: string, body?: Any): Promise<{ status: number; data: Any }> { const r = await fetch(`${PRINT}/${path}`, { method, headers: { "X-API-Key": k, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json().catch(() => ({})) }; }
const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z0-9]/g, "") === b.toLowerCase().replace(/[^a-z0-9]/g, "");
// Finds the printer's own names for our colours and sizes, and only keeps the ones it can send to the UK.
export function match(product: Any, colours: string[], sizes: string[]) {
  const out: Any = {}; for (const c of colours) for (const s of sizes) for (const v of product.variants ?? []) { const a = v.attributes ?? {}, ck = Object.keys(a).find((k) => /colou?r/i.test(k)), sk = Object.keys(a).find((k) => /^size$/i.test(k)); if (sizes[0] !== "One size" && (!ck || !sk || !same(a[ck], c) || !same(a[sk], s))) continue; if (v.shipsTo && !v.shipsTo.includes("GB")) continue; out[`${c}|${s}`] = { attributes: a, area: Object.keys(v.printAreaSizes ?? product.printAreas ?? { default: 1 })[0] ?? "default" }; break; } return out;
}
async function learn(k: string) {
  const items: Any[] = await rest("GET", "merch_items?select=*&order=sort"), seen: Any = {}; const bad: string[] = [];
  for (const i of items) {
    const p = (seen[i.sku] ??= await prodigi(k, "GET", `products/${i.sku}`)); if (p.status !== 200 || !p.data.product) { bad.push(i.title); continue; } const options = match(p.data.product, i.colours, i.sizes), first = Object.values(options)[0] as Any; if (!first) { bad.push(i.title); continue; }
    const big = Object.values(options).at(-1) as Any, q = (seen[`${i.sku}?`] ??= await prodigi(k, "POST", "quotes", { shippingMethod: "Budget", destinationCountryCode: "GB", currencyCode: "GBP", items: [{ sku: i.sku, copies: 1, attributes: big.attributes, assets: [{ printArea: big.area }] }] })), s = q.data.quotes?.[0]?.costSummary, n = (x: Any) => Number(x?.amount ?? 0), cost = Math.round(100 * (s?.totalCost ? n(s.totalCost) : (n(s?.items) + n(s?.shipping)) * 1.2));
    if (!cost || (s.items?.currency ?? "GBP") !== "GBP") { bad.push(i.title); continue; } await rest("PATCH", `merch_items?id=eq.${i.id}`, { options, cost, ...(cost >= i.pence ? { on_: false } : {}) }); if (cost >= i.pence) bad.push(i.title);
  }
  const note = bad.length ? `Couldn’t get these from the printer, or they cost too much: ${bad.join(", ")}. Switch them off or change the price.` : ""; await rest("PATCH", "merch_state?one=eq.true", { note, checked_at: new Date().toISOString() }); return note;
}
export async function settle(s: Any) { if (s?.metadata?.musi === "merch" && s.payment_status === "paid" && s.currency === "gbp") { const d = s.shipping_details ?? s.collected_information?.shipping_details; await rest("POST", "rpc/merch_paid", { sid: s.id, got: s.amount_total, live_: s.livemode, name_: d?.name ?? "", address_: d?.address ?? null, email_: s.customer_details?.email ?? "" }); } }
const moved = (o: string, to_: string, x: Any = {}) => rest("POST", "rpc/merch_moved", { o, to_, printer_: x.printer ?? "", tracking_: x.tracking ?? "", note_: x.note ?? "" });
export async function send(k: string, o: Any) {
  const a = o.address, r = await prodigi(k, "POST", "orders", { merchantReference: `Musi ${o.no}`, shippingMethod: "Budget", idempotencyKey: o.id, recipient: { name: o.name, email: o.email || undefined, address: { line1: a.line1, line2: a.line2 || undefined, postalOrZipCode: a.postal_code, countryCode: a.country, townOrCity: a.city, stateOrCounty: a.state || undefined } }, items: o.lines.map((l: Any, i: number) => ({ merchantReference: `${o.no}-${i + 1}`, sku: l.sku, copies: l.n, sizing: "fitPrintArea", attributes: l.options.attributes, assets: [{ printArea: l.options.area, url: `${ART}${l.art}.png` }] })) });
  if (r.status === 409 || r.status === 429 || r.status >= 500) return; // Same order, same key, so trying again can't print it twice.
  const id = r.data.order?.id; if (r.status === 200 && id) return moved(o.id, "printing", { printer: id, note: /withissues/i.test(r.data.outcome ?? "") ? "The printer has a question. Look at this order on Prodigi." : "" });
  console.error("merch: printer", o.no, r.status, JSON.stringify(r.data).slice(0, 400)); return moved(o.id, "problem", { note: r.status === 401 || r.status === 403 ? "The printer didn’t accept the key." : "The printer wouldn’t take this order." });
}
export async function look(k: string, o: Any) {
  const r = await prodigi(k, "GET", `orders/${o.printer}`), d = r.data.order; if (r.status !== 200 || !d) return; if (/cancel/i.test(d.status?.stage ?? "")) return moved(o.id, "problem", { note: "The printer cancelled this order." });
  const sent = (d.shipments ?? []).filter((s: Any) => /^shipped$/i.test(s.status ?? "")); if (/^complete$/i.test(d.status?.stage ?? "") || (sent.length && sent.length === d.shipments.length)) await moved(o.id, "posted", { tracking: sent.find((s: Any) => s.tracking?.url)?.tracking.url ?? "" });
}
async function tick() {
  await loadKey(); if (key()) for (const o of await rest("GET", `merch_orders?status=eq.new&session=not.is.null&created_at=gt.${new Date(Date.now() - 90000000).toISOString()}&created_at=lt.${new Date(Date.now() - 300000).toISOString()}&select=session&limit=15`)) await stripe("GET", `checkout/sessions/${o.session}`).then(settle).catch(() => {});
  const k = await rest("POST", "rpc/merch_key", {}); if (!k) return; for (const o of await rest("GET", "merch_orders?status=eq.paid&live=is.true&select=*&order=paid_at&limit=15")) await send(k, o).catch((e) => console.error("merch: send", o.no, e.message));
  if (new Date().getUTCMinutes() < 10) for (const o of await rest("GET", "merch_orders?status=eq.printing&select=id,no,printer&order=paid_at&limit=60")) await look(k, o).catch((e) => console.error("merch: look", o.no, e.message));
}
export async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors }); if (req.method === "GET") return new Response(new URL(req.url).searchParams.get("paid") === "1" ? "Thank you! Your order’s in. You can close this page and go back to Musi." : "No payment taken. You can close this page and go back to Musi.", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  try {
    const b = await req.json().catch(() => ({})); if (!req.headers.get("Authorization") && b.do === "tick") { await tick(); return reply({ ok: true }); }
    const who = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: SERVICE, Authorization: req.headers.get("Authorization") ?? "" } }); if (!who.ok) return reply({ error: "Sign in first." }, 401);
    const user = await who.json(), [me] = await rest("GET", `profiles?id=eq.${user.id}&select=role,banned_until`); if (!me || (me.banned_until && new Date(me.banned_until) > new Date())) throw new Say("Your account can’t do this right now.");
    if (b.setkey !== undefined || b.do === "learn") {
      if (me.role !== "founder") throw new Say("Only the founder can do this."); const k = b.setkey !== undefined ? String(b.setkey).trim() : await rest("POST", "rpc/merch_key", {}); if (!k || !/^[\w-]{20,80}$/.test(k)) throw new Say("That doesn’t look like a Prodigi key.");
      const t = await prodigi(k, "GET", "products/H-MUG-W"); if (t.status === 401 || t.status === 403) throw new Say("Prodigi said no to that key. Use the live one, not the sandbox one."); if (t.status !== 200) throw new Say("Prodigi isn’t answering right now. Try again in a minute.");
      if (b.setkey !== undefined) await rest("POST", "rpc/merch_key", { fresh: k }); return reply({ ok: true, note: await learn(k) });
    }
    await loadKey(); if (!key()) throw new Say("The shop isn’t open yet.");
    if (b.do === "check") { for (const o of await rest("GET", `merch_orders?member=eq.${user.id}&status=eq.new&session=not.is.null&order=created_at.desc&limit=3&select=session`)) await settle(await stripe("GET", `checkout/sessions/${o.session}`)); return reply({ ok: true }); }
    const o = await rest("POST", "rpc/merch_start", { m: user.id, basket: b.basket ?? [] }); if (o.no && !o.id) throw new Say(o.no);
    const back = (x: number) => `${URL_}/functions/v1/merch?paid=${x}`, line = (l: Any) => ({ quantity: l.n, price_data: { currency: "gbp", unit_amount: l.pence, product_data: { name: l.kind === "Mug" ? l.title : `${l.title}, ${l.colour}, ${l.size}`, images: { 0: `${ART}shots/${l.id}-${l.colour.toLowerCase()}.jpg` } } } });
    const s = await stripe("POST", "checkout/sessions", { mode: "payment", customer_email: user.email, client_reference_id: user.id, line_items: Object.fromEntries(o.lines.map((l: Any, i: number) => [i, line(l)])), shipping_address_collection: { allowed_countries: { 0: "GB" } }, shipping_options: { 0: { shipping_rate_data: { type: "fixed_amount", display_name: "UK delivery", fixed_amount: { amount: 0, currency: "gbp" } } } }, metadata: { musi: "merch", order: o.id }, payment_intent_data: { description: `Musi merch order ${o.no}`, receipt_email: user.email }, success_url: back(1), cancel_url: back(0), locale: "en-GB", custom_text: { submit: { message: "Printed just for you, then posted. You can send it back within 14 days of it arriving." } } });
    await rest("PATCH", `merch_orders?id=eq.${o.id}`, { session: s.id }); return reply({ url: s.url });
  } catch (e) { if (e instanceof Say) return reply({ error: e.message }); console.error("merch:", (e as Error).message); return reply({ error: "That didn’t work, and nothing’s been charged. Try again in a minute." }); }
}
if (import.meta.main) Deno.serve(handle);
