import { addRecording, pause, recordingBlob } from "./engine";
import { fresh, FX, keyName, type Bundle } from "./music";
import { db } from "./supabase";
import { useStudio } from "./store";
export type Shared = Bundle & { audio?: Record<string, string> };
const EXT: Record<string, string> = { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm", "video/webm": "webm", "audio/ogg": "ogg" }, MIME: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", webm: "audio/webm", ogg: "audio/ogg" };
export const current = (): Bundle => { const s = useStudio.getState(); return { name: s.name, bpm: s.bpm, music: s.music ?? { genre: "Trap", root: 0, minor: true }, tracks: s.tracks, fx: { reverb: s.reverb, tone: s.tone, delay: s.delay, drive: s.drive, ratio: s.ratio } }; };
// Saves the open project to a collab as a new version. Recordings are uploaded to that collab's private folder.
export async function saveVersion(collab: string, note: string) {
  const b = current(), audio: Record<string, string> = {}; let missing = 0;
  const tracks = b.tracks.map((t) => (t.kind === "Audio" ? { ...t, regions: t.regions.map((r) => ({ ...r, buf: r.buf ?? t.id })) } : t));
  for (const id of Array.from(new Set(tracks.flatMap((t) => (t.kind === "Audio" ? t.regions.map((r) => r.buf!) : []))))) {
    const blob = await recordingBlob(id); if (!blob) { missing++; continue; }
    const ext = EXT[blob.type.split(";")[0]] ?? "webm", path = `${collab}/${id}.${ext}`;
    if (blob.size > 20 * 1024 * 1024) throw new Error("One of your recordings is over 20 MB. Try an MP3.");
    const { error } = await db!.storage.from("stems").upload(path, blob, { contentType: MIME[ext] });
    if (error && !/exists|duplicate/i.test(error.message)) throw new Error(`A recording didn’t upload: ${error.message}`);
    audio[id] = path;
  }
  if (missing) throw new Error("One of the recordings isn’t on this computer, so nothing was saved. Open the newest version and try again.");
  const { data, error } = await db!.from("collab_versions").insert({ collab, note, project: { ...b, tracks, audio } }).select("id").single();
  if (error) throw new Error(error.message);
  await db!.from("collabs").update({ bpm: b.bpm, music_key: keyName(b.music) }).eq("id", collab).eq("owner", (await db!.auth.getSession()).data.session?.user.id ?? "");
  if (useStudio.getState().collab === collab) useStudio.setState({ base: data.id });
  return data.id as string;
}
// Checks a shared project before opening it, because it was made by someone else.
export function safe(raw: unknown): Shared | null {
  const p = raw as Shared, num = (v: unknown, a: number, b: number) => typeof v === "number" && v >= a && v <= b;
  if (!p || typeof p.name !== "string" || !num(p.bpm, 40, 240) || !p.music || !num(p.music.root, 0, 11) || !Array.isArray(p.tracks) || p.tracks.length > 40) return null;
  for (const t of p.tracks) {
    if (typeof t?.id !== "string" || typeof t.name !== "string" || !/^#[0-9a-f]{6}$/i.test(t.color) || !num(t.volume, 0, 1) || !Array.isArray(t.regions) || t.regions.length > 200) return null;
    if (t.regions.some((r) => typeof r?.id !== "string" || !num(r.start, 0, 128) || !num(r.length, 0.01, 128))) return null;
    if (t.pattern && (!num(t.pattern.len, 1, 64) || !Array.isArray(t.pattern.notes) || t.pattern.notes.length > 800 || t.pattern.notes.some((n) => !num(n.s, 0, 64) || !num(n.l, 0.01, 64) || !num(n.p, 0, 127) || !num(n.v, 0, 1)))) return null;
  }
  return { ...p, fx: { ...FX, ...p.fx } };
}
export async function openShared(raw: unknown, link?: { collab: string; base: string }) {
  const p = safe(raw); if (!p) throw new Error("That project can’t be opened in this version of Musi.");
  for (const [id, path] of Object.entries(p.audio ?? {})) {
    if (await recordingBlob(id)) continue;
    const { data, error } = await db!.storage.from("stems").download(path); if (error) throw new Error("A recording in this project couldn’t be downloaded. Check your connection and try again.");
    await addRecording(id, data);
  }
  pause(); return useStudio.getState().start({ ...p, tracks: fresh(p.tracks) }, link);
}
