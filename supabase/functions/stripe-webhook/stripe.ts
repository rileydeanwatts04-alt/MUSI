// Shared by the premium and stripe-webhook functions. Talks to Stripe and saves what Stripe says, never what the app says.
export const URL_ = Deno.env.get("SUPABASE_URL") ?? "", SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
let now = "";
export const key = () => now;
export const useKey = (k: string) => { now = k; };
// The key saved from the admin panel comes first, then the STRIPE_SECRET_KEY secret. Read again for every request.
export const loadKey = async () => { now = ((await rest("POST", "rpc/stripe_key", {})) ?? Deno.env.get("STRIPE_SECRET_KEY") ?? "").trim(); };
export const isLive = () => /^(sk|rk)_live_/.test(key());
// deno-lint-ignore no-explicit-any
export type Any = any;
const VERSION = "2024-06-20";
const flat = (o: Any, at = ""): [string, string][] => Object.entries(o).flatMap(([k, v]) => { const name = at ? `${at}[${k}]` : k; return v === undefined || v === null ? [] : typeof v === "object" ? flat(v, name) : [[name, String(v)] as [string, string]]; });
export async function stripe(method: string, path: string, body?: Any, once?: string): Promise<Any> {
  const form = body ? new URLSearchParams(flat(body)).toString() : "", get = method === "GET";
  const res = await fetch(`https://api.stripe.com/v1/${path}${get && form ? `?${form}` : ""}`, { method, headers: { Authorization: `Bearer ${key()}`, "Stripe-Version": VERSION, "Content-Type": "application/x-www-form-urlencoded", ...(once ? { "Idempotency-Key": once } : {}) }, body: get ? undefined : form });
  const data = await res.json();
  if (!res.ok) { const e = new Error(data.error?.message ?? "Stripe error") as Any; e.code = data.error?.code; e.kind = data.error?.type; e.status = res.status; throw e; }
  return data;
}
export async function rest(method: string, path: string, body?: Any, prefer = ""): Promise<Any> {
  const res = await fetch(`${URL_}/rest/v1/${path}`, { method, headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json", ...(prefer ? { Prefer: prefer } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`Database: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}
export const PRODUCT: Record<string, string> = { plus: "musi_plus", artist: "musi_plus_artist", ultra: "musi_ultra" };
const tierOf = (product: string) => Object.keys(PRODUCT).find((t) => PRODUCT[t] === product);
const iso = (s?: number | null) => (s ? new Date(s * 1000).toISOString() : null);

// Asks Stripe for the subscription as it is right now and saves it. Safe to run any number of times, in any order.
export async function save(id: string): Promise<Any> {
  const checked = new Date().toISOString(), s = await stripe("GET", `subscriptions/${id}`), item = s.items.data[0], tier = tierOf(item.price.product);
  if (!tier) return null; // Not one of Musi's plans.
  const customer = typeof s.customer === "string" ? s.customer : s.customer.id, [who] = await rest("GET", `billing_customers?customer=eq.${customer}&select=member`);
  if (!who) return null;
  await rest("POST", "rpc/record_subscription", { j: { id: s.id, member: who.member, tier, next: s.metadata?.next && s.metadata.next !== tier ? s.metadata.next : "", status: s.status, amount: item.price.unit_amount, currency: s.currency, start: iso(s.current_period_start ?? item.current_period_start), end: iso(s.current_period_end ?? item.current_period_end), cancelling: !!s.cancel_at_period_end || !!s.cancel_at, live: s.livemode, checked_at: checked } });
  return s;
}
