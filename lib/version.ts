import { BUILD } from "./build";
import { db } from "./supabase";
import { iphone } from "./phone";
export type Release = { version: string; build: number; file: string; sha256: string };
// Which update the founder has published. False means this copy is current, null means offline.
export async function newer(): Promise<Release | null | false> {
  if (iphone()) return false; // The App Store looks after iPhone updates.
  const { data, error } = await db!.from("app_config").select("value").eq("key", "release").maybeSingle();
  if (error) return null;
  try { const r = JSON.parse(data!.value) as Release; return r.build > BUILD ? r : false; } catch { return false; }
}
// The desktop app answers this address by fetching the update and reopening Musi.
export const install = () => fetch("/__update").catch(() => {});
