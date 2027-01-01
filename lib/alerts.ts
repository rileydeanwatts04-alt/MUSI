import { db } from "./supabase";
import { web } from "./phone";
// Alerts outside the app. Phones use the browser's push alerts; computers show their own pop-ups while Musi is running.
export type Way = "push" | "computer" | "old" | "home" | "blocked" | "none";
export const KINDS = [["chats", "Private chats", "Someone messages you"], ["calls", "Calls", "Someone’s ringing you"], ["groups", "Group chats", "New messages, every 10 minutes at most"], ["social", "Likes, comments and followers", "On your posts and profile"], ["events", "Songs, lives, gigs and events", "New music, and when something’s starting"], ["musi", "News from Musi", "Your ideas and membership"]] as const;
const OFF = "musi-alerts-off"; // Alerts turned off on this device only.
export const offHere = () => { try { return localStorage.getItem(OFF) === "1"; } catch { return false; } };
export const setOffHere = (v: boolean) => { try { if (v) localStorage.setItem(OFF, "1"); else localStorage.removeItem(OFF); } catch { /* private window */ } };
export const standing = () => !!(navigator as Navigator & { standalone?: boolean }).standalone || matchMedia("(display-mode: standalone)").matches;
const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
type Shell = { alerts: boolean; stay: boolean };
export const shell = async (body?: object): Promise<(Shell & { shown?: boolean }) | null> => { try { const r = await fetch("/__alerts", body ? { method: "POST", body: JSON.stringify(body) } : undefined); return r.ok && r.headers.get("Content-Type")?.includes("json") ? await r.json() : null; } catch { return null; } };
export async function way(): Promise<Way> {
  if (location.protocol === "musi:") return (await shell())?.alerts ? "computer" : "old";
  if (!web()) return "none";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return apple() && !standing() ? "home" : "none";
  return Notification.permission === "denied" ? "blocked" : "push";
}
const bytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error("slow")), 10000))]);
const keep = async (s: PushSubscription) => { const j = s.toJSON(); const { error } = await db!.rpc("push_save", { endpoint_: s.endpoint, p256dh_: j.keys?.p256dh, auth_: j.keys?.auth }); if (error) throw new Error(error.message); };
export const subscribed = async () => { try { return Notification.permission === "granted" && !!(await (await ready()).pushManager.getSubscription()); } catch { return false; } };
// Call this straight from a button press, or the phone won't ask.
export async function turnOn(): Promise<string> {
  const ok = await Notification.requestPermission(); if (ok !== "granted") return ok === "denied" ? "Your phone has alerts blocked for Musi. You can allow them in its settings." : "";
  try {
    const reg = await ready(), { data } = await db!.functions.invoke("push", { body: { ask: "key" } }); if (!data?.key) throw new Error("key");
    let s = await reg.pushManager.getSubscription(); const mine = s?.options.applicationServerKey; if (s && mine && btoa(String.fromCharCode(...new Uint8Array(mine))) !== btoa(String.fromCharCode(...bytes(data.key)))) { await s.unsubscribe(); s = null; }
    await keep(s ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(data.key) }))); setOffHere(false); return "on";
  } catch { return "Alerts didn’t turn on. Check your connection and try again."; }
}
export async function turnOff() { setOffHere(true); try { const s = await (await ready()).pushManager.getSubscription(); if (s) { await db!.rpc("push_drop", { endpoint_: s.endpoint }); await s.unsubscribe(); } } catch { /* already gone */ } }
// Keeps this phone tied to whoever is signed in now.
export async function refresh() { if (!offHere() && (await way()) === "push" && (await subscribed())) try { await keep((await (await ready()).pushManager.getSubscription())!); } catch { /* next time */ } }
// Before signing out, so the next person doesn't get your alerts.
export async function forget() { if (!web() || !("serviceWorker" in navigator) || !("Notification" in window) || Notification.permission !== "granted") return; try { const s = await (await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(no, 1500))])).pushManager.getSubscription(); if (s) await Promise.race([db!.rpc("push_drop", { endpoint_: s.endpoint }), new Promise((r) => setTimeout(r, 2500))]); } catch { /* no alerts here */ } }
