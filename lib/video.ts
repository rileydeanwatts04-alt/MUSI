import { db } from "./supabase";
import { fitImage } from "./image";
// Short videos on posts. The first picture is saved with the post, so nothing downloads until someone presses play.
const TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" }, MAX = 50 * 1024 * 1024, LONGEST = 180;
export type Film = { file: File; type: string; ext: string; url: string; poster: string };
export const videoUrl = (p: string) => db!.storage.from("videos").getPublicUrl(p).data.publicUrl;
export const dropVideo = (p: string) => db!.storage.from("videos").remove([p]);
const wait = (v: HTMLVideoElement, name: string) => new Promise<void>((ok, no) => { const t = setTimeout(() => no(new Error("slow")), 15000); v.addEventListener(name, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener("error", () => { clearTimeout(t); no(new Error("cannot play")); }, { once: true }); });
// iPhones can record in HEVC, which many computers and Android phones can't play. The name of the format sits near the start or end of the file.
async function hevc(f: File) { for (const part of [f.slice(0, 2e6), f.slice(-2e6)]) { const t = new TextDecoder("latin1").decode(await part.arrayBuffer()); if (/hvc1|hev1/.test(t)) return true; } return false; }
export async function readVideo(file: File): Promise<Film> {
  const type = file.type || (/\.mov$/i.test(file.name) ? "video/quicktime" : /\.webm$/i.test(file.name) ? "video/webm" : "video/mp4"), ext = TYPES[type];
  if (!ext) throw new Error("Use an MP4, MOV or WebM video.");
  if (file.size > MAX) throw new Error("Videos can be up to 50 MB. Trim it, or record in 720p, and try again.");
  if (ext !== "webm" && (await hevc(file))) throw new Error("Some phones and computers can’t play this video. On iPhone, go to Settings, Camera, Formats, choose Most Compatible, and record it again.");
  const url = URL.createObjectURL(file), v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto";
  try {
    const ready = wait(v, "loadeddata"); v.src = url; v.load(); await ready;
    if (!v.videoWidth) throw new Error("cannot play");
    if (Number.isFinite(v.duration) && v.duration > LONGEST) { URL.revokeObjectURL(url); throw new Error("Videos can be up to 3 minutes."); }
    const at = Math.min(1, (Number.isFinite(v.duration) ? v.duration : 1) / 3), moved = wait(v, "seeked"); v.currentTime = at; await moved;
    const c = document.createElement("canvas"), s = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s); c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    const shot = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.8)); if (!shot) throw new Error("cannot play");
    return { file, type, ext, url, poster: await fitImage(new File([shot], "poster.jpg", { type: "image/jpeg" }), 960) };
  } catch (e) { URL.revokeObjectURL(url); throw (e as Error).message.startsWith("Videos") ? e : new Error("This video won’t play here. Try an MP4."); }
  finally { v.removeAttribute("src"); v.load(); }
}
export async function putVideo(me: string, f: Film) {
  const { data } = await db!.rpc("video_room"); if (data === false) return { path: "", error: { message: "You can post 5 videos a day, and Musi may be out of video space. Try again tomorrow." } };
  const path = `${me}/${crypto.randomUUID()}.${f.ext}`, { error } = await db!.storage.from("videos").upload(path, f.file, { contentType: f.type, cacheControl: "31536000" }); return { path, error };
}
