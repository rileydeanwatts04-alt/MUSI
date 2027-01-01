import { useEffect, useState } from "react";
import { db } from "./supabase";
// Cover art. A song posted with a photo uses that photo. Pictures are fetched a few at a time and only once.
const have = new Map<string, string>(), want = new Set<string>(), tell = new Map<string, Set<(v: string) => void>>(); let t = 0;
const fetchAll = async () => { const ids = [...want].slice(0, 30); ids.forEach((x) => want.delete(x)); if (want.size) t = window.setTimeout(fetchAll, 60); else t = 0; const { data } = await db!.from("posts").select("id,image").in("id", ids); ids.forEach((id) => { const v = data?.find((x) => x.id === id)?.image ?? ""; if (data) have.set(id, v); tell.get(id)?.forEach((f) => f(v)); }); };
export function useArt(id: string) {
  const [src, setSrc] = useState(have.get(id) ?? "");
  useEffect(() => { const old = have.get(id); setSrc(old ?? ""); if (old !== undefined || !db || !/^[\w-]{1,40}$/.test(id)) return; const s = tell.get(id) ?? new Set(); s.add(setSrc); tell.set(id, s); want.add(id); if (!t) t = window.setTimeout(fetchAll, 30); return () => { s.delete(setSrc); }; }, [id]);
  return src;
}
