// musi+ memberships. The app asks for things here; only Stripe's own answers unlock anything.
// The founder saves the Stripe key in the admin panel (or as the secret STRIPE_SECRET_KEY). Connecting also sets up the webhook.
import { type Any, isLive, key, loadKey, PRODUCT, rest, save, SERVICE, stripe, URL_, useKey } from "./stripe.ts";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (body: Any, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
class Say extends Error {} // A message that is fine to show the person.
const DONE = ["canceled", "incomplete_expired"], HOOK = `${URL_}/functions/v1/stripe-webhook`;
const EVENTS = ["checkout.session.completed", "checkout.session.async_payment_succeeded", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "invoice.paid", "invoice.payment_failed", "invoice.payment_action_required"];

async function customer(user: Any) {
  const live = isLive(), [row] = await rest("GET", `billing_customers?member=eq.${user.id}&live=is.${live}&select=customer`);
  if (row) return row.customer as string;
  const c = await stripe("POST", "customers", { email: user.email, metadata: { musi_member: user.id } }, `musi-customer-${user.id}`);
  await rest("POST", "billing_customers?on_conflict=member,live", { member: user.id, live, customer: c.id }, "resolution=ignore-duplicates");
  return (await rest("GET", `billing_customers?member=eq.${user.id}&live=is.${live}&select=customer`))[0].customer as string;
}
// Finds the price in Stripe, or makes it the first time. A new amount makes a new price; people already paying keep theirs.
async function price(t: Any) {
  const look = `musi_${t.id}_gbp_${t.price}`, found = (await stripe("GET", "prices", { lookup_keys: { 0: look }, active: true })).data[0];
  if (found) return found.id as string;
  try { await stripe("GET", `products/${PRODUCT[t.id]}`); } catch (e) { if ((e as Any).status !== 404) throw e; try { await stripe("POST", "products", { id: PRODUCT[t.id], name: t.name, description: t.tagline || undefined }); } catch (x) { if ((x as Any).code !== "resource_already_exists") throw x; } }
  return (await stripe("POST", "prices", { product: PRODUCT[t.id], currency: "gbp", unit_amount: t.price, recurring: { interval: "month" }, lookup_key: look }, look)).id as string;
}
const plan = async (id: unknown) => { if (id !== "plus" && id !== "artist" && id !== "ultra") throw new Say("Pick a plan."); const [t] = await rest("GET", `tiers?id=eq.${id}&select=*`); if (!t.selling) throw new Say("That plan isn’t on sale right now."); return t; };
const current = async (c: string) => (await stripe("GET", "subscriptions", { customer: c, status: "all", limit: 20 })).data.find((s: Any) => !DONE.includes(s.status) && s.status !== "incomplete" && Object.values(PRODUCT).includes(s.items.data[0]?.price.product));
const need = async (c: string) => { const s = await current(c); if (!s) throw new Say("You don’t have a paid membership to change."); return s; };
// A planned downgrade is held in a Stripe schedule. Let go of it before making any other change.
const release = async (s: Any) => { const id = typeof s.schedule === "string" ? s.schedule : s.schedule?.id; if (id) await stripe("POST", `subscription_schedules/${id}/release`, {}); };

const jobs: Record<string, (user: Any, b: Any, role: string) => Promise<Any>> = {
  async checkout(user, b, role) {
    if (role !== "member") throw new Say("You run Musi, so you already have everything free.");
    const t = await plan(b.tier), c = await customer(user);
    if (await current(c)) throw new Say("You already have a membership. You can change it on the musi+ page.");
    // Only one open checkout at a time, so nobody can pay twice.
    for (const s of (await stripe("GET", "checkout/sessions", { customer: c, status: "open", limit: 10 })).data) await stripe("POST", `checkout/sessions/${s.id}/expire`, {}).catch(() => {});
    const page = (x: string) => `${URL_}/functions/v1/premium-done?${x}`;
    const s = await stripe("POST", "checkout/sessions", { mode: "subscription", customer: c, client_reference_id: user.id, line_items: { 0: { price: await price(t), quantity: 1 } }, success_url: page("paid=1"), cancel_url: page("paid=0"), locale: "en-GB",
      subscription_data: { metadata: { musi_member: user.id }, description: `Musi · ${t.name}` }, custom_text: { submit: { message: `You’re paying Musi £${(t.price / 100).toFixed(2)} a month until you cancel. You can cancel any time inside the app.` } } });
    return { url: s.url };
  },
  async sync(user) { const [row] = await rest("GET", `billing_customers?member=eq.${user.id}&live=is.${isLive()}&select=customer`); if (row) for (const s of (await stripe("GET", "subscriptions", { customer: row.customer, status: "all", limit: 5 })).data) await save(s.id); return { ok: true }; },
  // What moving up would cost today, worked out by Stripe.
  async preview(user, b) { const t = await plan(b.tier), c = await customer(user), s = await need(c); const i = await stripe("GET", "invoices/upcoming", { customer: c, subscription: s.id, subscription_items: { 0: { id: s.items.data[0].id, price: await price(t) } }, subscription_proration_behavior: "always_invoice" }); return { today: Math.max(0, i.amount_due) }; },
  async change(user, b) {
    const t = await plan(b.tier), c = await customer(user), s = await need(c), item = s.items.data[0], now = item.price.product;
    if (now === PRODUCT[t.id]) { await release(s); await stripe("POST", `subscriptions/${s.id}`, { metadata: { next: "" }, cancel_at_period_end: false }); await save(s.id); return { ok: true, now: true }; }
    if (!["active", "trialing"].includes(s.status)) throw new Say("Sort out your last payment first, then you can change plan.");
    const id = await price(t);
    if (t.price > item.price.unit_amount) {
      await release(s);
      try { await stripe("POST", `subscriptions/${s.id}`, { items: { 0: { id: item.id, price: id } }, proration_behavior: "always_invoice", payment_behavior: "error_if_incomplete", metadata: { next: "" }, cancel_at_period_end: false }); }
      catch (e) { if ((e as Any).kind === "card_error" || (e as Any).status === 402) throw new Say("Your card didn’t go through, so nothing has changed. Update your card and try again."); throw e; }
      await save(s.id); return { ok: true, now: true };
    }
    // Moving down: they keep what they paid for until the month ends, then the cheaper plan starts.
    await release(s); if (s.cancel_at_period_end) await stripe("POST", `subscriptions/${s.id}`, { cancel_at_period_end: false });
    const plan_ = await stripe("POST", "subscription_schedules", { from_subscription: s.id }), p = plan_.phases[0];
    await stripe("POST", `subscription_schedules/${plan_.id}`, { end_behavior: "release", proration_behavior: "none", phases: { 0: { items: { 0: { price: item.price.id, quantity: 1 } }, start_date: p.start_date, end_date: p.end_date }, 1: { items: { 0: { price: id, quantity: 1 } }, iterations: 1, proration_behavior: "none" } } });
    await stripe("POST", `subscriptions/${s.id}`, { metadata: { next: t.id } }); await save(s.id); return { ok: true, now: false };
  },
  async cancel(user) { const s = await need(await customer(user)); await release(s); await stripe("POST", `subscriptions/${s.id}`, { cancel_at_period_end: true, metadata: { next: "" } }); await save(s.id); return { ok: true }; },
  async keep(user) { const s = await need(await customer(user)); await release(s); await stripe("POST", `subscriptions/${s.id}`, { cancel_at_period_end: false, metadata: { next: "" } }); await save(s.id); return { ok: true }; },
  // Stripe's own page for changing card and seeing receipts.
  async card(user) {
    const c = await customer(user), all = (await stripe("GET", "billing_portal/configurations", { active: true, limit: 20 })).data; let conf = all.find((x: Any) => x.metadata?.app === "musi");
    conf ??= await stripe("POST", "billing_portal/configurations", { business_profile: { headline: "Musi memberships" }, features: { payment_method_update: { enabled: true }, invoice_history: { enabled: true } }, metadata: { app: "musi" } });
    return { url: (await stripe("POST", "billing_portal/sessions", { customer: c, configuration: conf.id, return_url: `${URL_}/functions/v1/premium-done?card=1` })).url };
  },
  // The founder pastes the key in the admin panel. It is tried first and only kept if everything works. It is never sent back.
  async setkey(u, b, role) {
    if (role !== "founder") throw new Say("Only the founder can connect payments.");
    const k = typeof b.key === "string" ? b.key.trim() : "";
    if (/^pk_/.test(k)) throw new Say("That’s the publishable key. You need the one called Secret key, which starts sk_live_.");
    if (/^rk_/.test(k)) throw new Say("That’s a restricted key. You need the one called Secret key, which starts sk_live_.");
    if (/^mk_/.test(k)) throw new Say("That’s an ID, not the key. You need the Secret key, which starts sk_live_.");
    if (!/^sk_(live|test)_[A-Za-z0-9]{16,250}$/.test(k)) throw new Say("That doesn’t look right. Copy the whole Secret key. It starts sk_live_.");
    useKey(k); let a: Any;
    try { a = await stripe("GET", "account"); } catch (e) { if ((e as Any).status === 401) throw new Say("Stripe says that key doesn’t work. It may have been deleted. Copy a new one from Stripe."); throw e; }
    await jobs.connect(u, b, role); await rest("POST", "rpc/stripe_key", { fresh: k });
    return { ok: true, live: isLive(), charges: !!a.charges_enabled, payouts: !!a.payouts_enabled };
  },
  async connect(_u, _b, role) {
    if (role !== "founder") throw new Say("Only the founder can connect payments.");
    for (const h of (await stripe("GET", "webhook_endpoints", { limit: 100 })).data) if (h.url === HOOK) await stripe("DELETE", `webhook_endpoints/${h.id}`);
    const h = await stripe("POST", "webhook_endpoints", { url: HOOK, enabled_events: Object.fromEntries(EVENTS.map((e, i) => [i, e])), description: "Musi memberships", api_version: "2024-06-20" });
    await rest("POST", "rpc/hook_secret", { fresh: h.secret });
    for (const t of await rest("GET", "tiers?select=*")) await price(t);
    return { ok: true, live: isLive() };
  },
};
export async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const auth = req.headers.get("Authorization") ?? "", who = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: SERVICE, Authorization: auth } });
    if (!who.ok) return reply({ error: "Sign in first." }, 401);
    const user = await who.json(), b = await req.json().catch(() => ({})), [me] = await rest("GET", `profiles?id=eq.${user.id}&select=role`);
    if (!me) return reply({ error: "Sign in first." }, 401);
    await loadKey(); const hook = !!key() && !!(await rest("POST", "rpc/hook_secret", {}));
    if (b.do === "status") return reply({ ready: hook, ...(me.role === "founder" ? { key: !!key(), hook, live: isLive() } : {}) });
    if (!Object.hasOwn(jobs, b.do)) return reply({ error: "Unknown request." }, 400);
    if (b.do !== "setkey" && (!key() || (!hook && b.do !== "connect"))) throw new Say(me.role === "founder" ? "Payments aren’t connected yet." : "Memberships aren’t on sale yet. Check back soon.");
    return reply(await jobs[b.do](user, b, me.role));
  } catch (e) {
    if (e instanceof Say) return reply({ error: e.message });
    console.error("premium:", (e as Error).message);
    return reply({ error: (e as Any).status === 401 ? "Stripe didn’t accept the key. The founder needs to save it again." : "That didn’t work. Nothing has been charged by this step. Try again in a minute." });
  }
}
if (import.meta.main) Deno.serve(handle);
