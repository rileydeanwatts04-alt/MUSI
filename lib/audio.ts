import { db } from "./supabase";
// Songs up to 10 MB live in "clips". Longer ones, from musi+ Artist members, live in "tracks" and their saved path starts with tracks/.
export const MB = 1024 * 1024, NORMAL = 10 * MB, LONG = 50 * MB;
const split = (p: string): [string, string] => (p.startsWith("tracks/") ? ["tracks", p.slice(7)] : ["clips", p]);
export const songUrl = (p: string) => { const [b, f] = split(p); return db!.storage.from(b).getPublicUrl(f).data.publicUrl; };
export const dropSong = (p: string) => { const [b, f] = split(p); return db!.storage.from(b).remove([f]); };
export async function putSong(me: string, file: Blob, ext: string, type: string) {
  const long = file.size > NORMAL, path = `${me}/${crypto.randomUUID()}.${ext}`, { error } = await db!.storage.from(long ? "tracks" : "clips").upload(path, file, { contentType: type });
  return { path: long ? `tracks/${path}` : path, error };
}
