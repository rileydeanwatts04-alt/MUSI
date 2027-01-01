import { BUILD } from "./build";
import { db } from "./supabase";
import { inApp, iphone, web } from "./phone";
export type Release = { version: string; build: number; file: string; sha256: string };
// Which update the founder has published. False means this copy is current, null means offline.
export async function newer(): Promise<Release | null | false> {
  if (iphone() || inApp()) return false; // The App Store looks after iPhone updates.
  const { data, error } = await db!.from("app_config").select("value").eq("key", "release").maybeSingle();
  if (error) return null;
  try { const r = JSON.parse(data!.value) as Release; return r.build > BUILD ? r : false; } catch { return false; }
}
// The apps answer this address by fetching the update and reopening Musi. In a browser the page has to reload itself.
let failed = false;
export async function install() {
  if (!web()) return void fetch("/__update").catch(() => {});
  if (failed || !navigator.serviceWorker?.controller) return location.reload();
  const r = await fetch("/__update").then((x) => x.json()).catch(() => null);
  if (r?.ok && r.changed) location.reload(); else { failed = true; dispatchEvent(new Event("musi-no-update")); }
}
