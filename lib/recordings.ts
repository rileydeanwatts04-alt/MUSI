import { useStudio } from "./store";
const EXT: Record<string, string> = { "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm", "video/webm": "webm", "audio/ogg": "ogg" };
export type Old = { id: string; name: string; blob: Blob };
// Recordings made in Musi's old studio, which live only on this computer.
export const oldRecordings = () => new Promise<Old[]>((done) => {
  const r = indexedDB.open("musi-audio", 1); r.onupgradeneeded = () => r.result.createObjectStore("a"); r.onerror = () => done([]);
  r.onsuccess = () => { try { const s = r.result.transaction("a").objectStore("a"), keys = s.getAllKeys(), all = s.getAll(); all.onerror = () => done([]); all.onsuccess = () => { const { projects, uploads } = useStudio.getState(); done(keys.result.map((k, i) => { const id = String(k), up = uploads.find((u) => u.id === id), p = projects.find((x) => x.tracks?.some((t) => t.id === id || t.regions?.some((g) => g.buf === id))), t = p?.tracks.find((x) => x.id === id || x.regions?.some((g) => g.buf === id)); return { id, name: up?.name ?? (p ? `${p.name} – ${t?.name}` : "Recording"), blob: all.result[i] as Blob }; }).filter((x) => x.blob instanceof Blob)); r.result.close(); }; } catch { done([]); } };
});
export const save = (o: Old) => { const a = document.createElement("a"), ext = EXT[o.blob.type.split(";")[0]] ?? "webm"; a.href = URL.createObjectURL(o.blob); a.download = `${o.name.replace(/\.\w{2,4}$/, "").replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "Recording"}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
