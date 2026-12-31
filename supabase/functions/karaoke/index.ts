// Keeps Musi's list of karaoke songs up to date, using YouTube's own services. It only ever stores names and video IDs, never any music.
// With a YouTube key it reads each whole channel. Without one it still picks up the newest songs, and checks links people add.
import { createClient } from "npm:@supabase/supabase-js@2";
// Karaoke labels that let their videos play in other apps. Sing King doesn't today (checked 31 December 2026: every video refused). It's kept
// here because YouTube says song by song whether it's allowed, so its songs appear by themselves if Sing King ever switches that on.
type Label = { name: string; id: string; handle: string; songFirst?: boolean };
const LABELS: Label[] = [{ name: "Zoom Karaoke", id: "UCrk8mp-ugqtAbjif6JARjlw", handle: "@zoomkaraokeofficial" }, { name: "Party Tyme Karaoke", id: "UCWLqO9ztz16a_Ko4YB9PnFQ", handle: "" }, { name: "KaraFun", id: "UCbqcG1rdt9LMwOJN4PyGTKg", handle: "", songFirst: true }, { name: "Stingray Karaoke", id: "UCYi9TC1HC_U2kaRAK6I4FSQ", handle: "" }, { name: "Sing King", id: "UCwTRjvjVge51X-ILJ4i22ew", handle: "@singkingkaraoke" }];
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
type Song = { video: string; song: string; artist: string; channel?: string; secs?: number; ok?: boolean; at?: string };
const plain = (s: string) => s.replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
// "Adele - Hello (Karaoke Version)" becomes the song and the artist. KaraFun writes them the other way round.
// Long mixes, Shorts, singing-along versions and anything that isn't one karaoke song are left out.
export function named(title: string, songFirst = false): { song: string; artist: string } | null {
  const t = plain(title); if (!/karaoke/i.test(t) || /mini karaoke|#\w|playlist|compilation|non.?stop|\bhours?\b|\bmix\b|\bvol\.|karaoke songs|best karaoke|best of|top \d+|live\s*stream|versione karaoke|version karaok|versión karaoke|karaoke version from .*(medley)|vocal version|karaoke by /i.test(t) || (songFirst && !/karaoke version/i.test(t))) return null;
  const extra = [/without backing/i.test(t) && "no backing vocals", /acoustic karaoke/i.test(t) && "acoustic", /(lower|higher|female|male) key/i.exec(t)?.[0].toLowerCase()].filter(Boolean).join(", ");
  const x = t.split(/\s\|\s/)[0].replace(/[([][^)\]]*(karaoke|backing vocals|lyrics)[^)\]]*[)\]]/gi, "").replace(/\s*[-–—]?\s*karaoke( version)?( from zoom( karaoke)?)?/gi, "").replace(/\bwith lyrics( on screen)?\b/gi, "").replace(/\s*\*+$/, "").replace(/\s{2,}/g, " ").trim().replace(/[-–—\s]+$/, "");
  const i = songFirst ? Math.max(x.lastIndexOf(" - "), x.lastIndexOf(" – ")) : x.search(/\s[-–—]\s/), a = i > 0 ? x.slice(0, i).trim() : "", b = i > 0 ? x.slice(i + 3).trim() : x, song = songFirst && i > 0 ? a : b, artist = i > 0 ? (songFirst ? b : a) : "";
  return song && !/^[-–—\s]*$/.test(song) ? { song: extra ? `${song} (${extra})` : song, artist } : null;
}
const secs = (d: string) => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d ?? ""); return m ? Number(m[1] ?? 0) * 86400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0) : 0; };
async function api(path: string, key: string, q: Record<string, string>) { const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(q)}`, { headers: { "X-goog-api-key": key }, signal: AbortSignal.timeout(15000) }); if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(`${r.status} ${e?.error?.errors?.[0]?.reason ?? ""}`); } return r.json(); }
// One page is 50 videos: their names, then how long they are and whether they can play outside YouTube.
async function page(key: string, l: Label, token: string) {
  const list = await api("playlistItems", key, { part: "contentDetails", playlistId: "UU" + l.id.slice(2), maxResults: "50", ...(token ? { pageToken: token } : {}) }), ids = (list.items ?? []).map((i: { contentDetails: { videoId: string } }) => i.contentDetails.videoId), out: Song[] = [];
  if (ids.length) for (const v of (await api("videos", key, { part: "snippet,contentDetails,status", id: ids.join(","), maxResults: "50" })).items ?? []) { const n = named(v.snippet.title, l.songFirst), s = secs(v.contentDetails.duration); if (n && s > 75 && s < 660 && v.snippet.channelId === l.id) out.push({ video: v.id, ...n, channel: l.name, secs: s, ok: v.status.embeddable && v.status.privacyStatus === "public", at: v.snippet.publishedAt }); }
  return { out, next: list.nextPageToken ?? "" };
}
async function check(id: string): Promise<Song | string> {
  const r = await fetch(`https://www.youtube.com/oembed?${new URLSearchParams({ format: "json", url: `https://www.youtube.com/watch?v=${id}` })}`, { signal: AbortSignal.timeout(8000) });
  if (r.status === 401 || r.status === 403) return "The channel doesn't let this video play outside YouTube. That's true of all Sing King's videos right now. Try Zoom Karaoke, Party Tyme, KaraFun or Stingray."; if (!r.ok) return r.status >= 500 || r.status === 429 ? "YouTube isn't answering. Try again in a minute." : "YouTube can't find that video. Check the link.";
  const o = await r.json(), at = new URL(o.author_url).pathname.toLowerCase(), l = LABELS.find((x) => at === `/${x.handle}` || at === `/channel/${x.id.toLowerCase()}` || String(o.author_name).toLowerCase().replace(/ (karaoke )?(channel|official)$/, "") === x.name.toLowerCase() || (x.name === "KaraFun" && o.author_name === "KaraFun Karaoke"));
  if (!l) return "That isn't from one of our karaoke channels. Use Zoom Karaoke, Party Tyme, KaraFun or Stingray Karaoke."; const n = named(o.title, l.songFirst); return n ? { video: id, ...n, channel: l.name } : "That isn't one full karaoke song. Try another.";
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), body = await req.json().catch(() => ({}));
  const who = async () => { const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer /, "")); if (!user) return null; const { data: me } = await db.from("profiles").select("role,banned_until").eq("id", user.id).maybeSingle(); return me && !(me.banned_until && new Date(me.banned_until) > new Date()) ? me : null; };
  if (typeof body.link === "string") {
    if (!(await who())) return reply(200, { error: "Sign in first." }); const id = /(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(body.link.slice(0, 500))?.[1]; if (!id) return reply(200, { error: "Paste a YouTube link, like https://www.youtube.com/watch?v=…" });
    try { const s = await check(id); if (typeof s === "string") return reply(200, { error: s }); const { error } = await db.rpc("sing_put", { list: [s] }); return reply(200, error ? { error: "That didn't save. Try again." } : { song: s }); } catch { return reply(200, { error: "YouTube isn't answering. Try again in a minute." }); }
  }
  if (body.setkey !== undefined) {
    const me = await who(); if (me?.role !== "founder") return reply(200, { error: "Only the founder can change this." }); const key = String(body.setkey).trim(); if (!/^[A-Za-z0-9_.-]{30,120}$/.test(key)) return reply(200, { error: "That doesn't look like a YouTube key. Copy the whole thing and try again." });
    try { await page(key, LABELS[0], ""); } catch (e) { const s = (e as Error).message; console.error("YouTube key check:", s); return reply(200, { error: /accessNotConfigured|SERVICE_DISABLED/i.test(s) ? "The key works, but YouTube isn't switched on for it. Do step 2, wait a minute, then try again." : /^4/.test(s) ? "YouTube refused that key. Check it's the whole key, and that it isn't limited to certain websites." : "Couldn't reach YouTube. Try again in a minute." }); }
    const { error } = await db.rpc("sing_key", { fresh: key }); if (error) return reply(200, { error: "That didn't save. Try again." }); await db.from("sing_state").update({ page: "", full_at: null, ran_at: null, note: "" }).eq("id", true);
  }
  // Everything below can be run by the timer. It does nothing if it ran lately, so calling it a lot changes nothing.
  const { data: st } = await db.from("sing_state").select("*").single(), wait = st?.page ? 20000 : 20 * 36e5; if (!st || (st.ran_at && Date.now() - +new Date(st.ran_at) < wait)) return reply(200, { ok: true, resting: true });
  const { data: mine } = await db.from("sing_state").update({ ran_at: new Date().toISOString() }).eq("id", true).filter("ran_at", st.ran_at ? "eq" : "is", st.ran_at ?? null).select("id"); if (!mine?.length) return reply(200, { ok: true, resting: true });
  const { data: key } = await db.rpc("sing_key"), put = async (list: Song[]) => { if (list.length) { const { error } = await db.rpc("sing_put", { list }); if (error) throw new Error(error.message); } };
  try {
    if (key) {
      // "2:TOKEN" means we're partway through the third channel.
      let at = Number((st.page || "0:").split(":")[0]), token = (st.page || "0:").split(":")[1] ?? "", n = 0; const until = Date.now() + 45000;
      while (at < LABELS.length && Date.now() < until) { const p = await page(key, LABELS[at], token); await put(p.out); n += p.out.length; token = p.next; if (!token) at++; }
      const done = at >= LABELS.length; await db.from("sing_state").update({ page: done ? "" : `${at}:${token}`, note: "", ...(done ? { full_at: new Date().toISOString() } : {}) }).eq("id", true);
      // YouTube asks that nothing is kept for more than 30 days without checking it again. Songs that have gone from a channel drop out here.
      if (done) await db.from("sing_songs").update({ ok: false }).eq("ok", true).lt("checked_at", new Date(Date.now() - 3 * 864e5).toISOString());
      return reply(200, { ok: true, added: n, more: !done });
    }
    let n = 0; for (const l of LABELS.slice(0, 4)) { const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${l.id}`, { signal: AbortSignal.timeout(10000) })).text(); for (const e of xml.split("<entry>").slice(1)) { const id = /<yt:videoId>([^<]+)</.exec(e)?.[1]; if (!id || /\/shorts\//.test(e) || !named(/<title>([^<]+)</.exec(e)?.[1] ?? "", l.songFirst)) continue; const s = await check(id); if (typeof s !== "string") { await put([{ ...s, at: /<published>([^<]+)</.exec(e)?.[1] }]); n++; } } }
    const { data: old } = await db.from("sing_songs").select("video").eq("ok", true).lt("checked_at", new Date(Date.now() - 20 * 864e5).toISOString()).limit(60); for (const o of old ?? []) { const s = await check(o.video); if (typeof s !== "string") await put([s]); else if (!/isn't answering/.test(s)) await db.from("sing_songs").update({ ok: false }).eq("video", o.video); }
    return reply(200, { ok: true, added: n });
  } catch (e) { const s = (e as Error).message; console.error("Karaoke songs:", s); await db.from("sing_state").update({ note: /quota/i.test(s) ? "YouTube’s free daily limit was reached. It carries on tomorrow." : /^4/.test(s) ? "YouTube has stopped accepting the key. Add a new one." : "YouTube didn’t answer last time. It’ll try again." }).eq("id", true); return reply(200, { error: "stopped" }); }
});
