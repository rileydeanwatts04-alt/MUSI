// Adds a Spotify link to a member's list. The name and picture come from Spotify's public link lookup, so nobody can make them up. No Spotify key is needed.
const URL_ = Deno.env.get("SUPABASE_URL")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const admin = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" };
async function look(kind: string, id: string) {
  const r = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/${kind}/${id}`)}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) { await r.body?.cancel(); return { error: r.status === 404 || r.status === 400 ? "Spotify couldn’t find that. Check the link, or it may be private." : "Spotify isn’t answering right now. Try again in a minute." }; }
  const d = await r.json(), image = String(d.thumbnail_url ?? "");
  return { title: String(d.title ?? "").trim().slice(0, 200), image: image.length < 400 && /^https:\/\/[a-z0-9.-]+\.(scdn\.co|spotifycdn\.com)\//.test(image) ? image : "" };
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // A plain visit only checks that Spotify can be reached, using one fixed artist.
    if (req.method === "GET") { const c = await look("artist", "0TnOYISbd1XYRBk9myaseg"); return reply({ ok: !!c.title, ...c }); }
    const u = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: SERVICE, Authorization: req.headers.get("Authorization") ?? "" } });
    if (!u.ok) { await u.body?.cancel(); return reply({ error: "Sign in first." }, 401); }
    const user = await u.json(), { kind, id } = await req.json();
    if (!["artist", "track", "album", "playlist"].includes(kind) || !/^[A-Za-z0-9]{22}$/.test(String(id))) return reply({ error: "That isn’t a Spotify song, album, artist or playlist link." });
    const found = await look(kind, id);
    if (!found.title) return reply({ error: found.error ?? "Spotify didn’t say what that is. Try another link." });
    const r = await fetch(`${URL_}/rest/v1/rpc/add_spotify`, { method: "POST", headers: admin, body: JSON.stringify({ who: user.id, k: kind, sid: id, t: found.title, img: found.image }) });
    if (!r.ok) { const e = await r.json().catch(() => ({})); return reply({ error: e.code === "P0001" ? e.message : "That didn’t save. Try again." }); }
    return reply({ ok: true, title: found.title });
  } catch (e) { console.error("spotify", (e as Error).message); return reply({ error: "That didn’t work. Try again in a minute." }); }
});
