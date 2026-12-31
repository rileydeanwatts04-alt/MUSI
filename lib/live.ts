import { db } from "./supabase";
type Signal = { from: string; data: { peer: string; type: "hello" | "offer" | "answer" | "bye"; sdp?: string } };
export type Said = { id: string; name: string; author: string; body: string; at: string };
export type Tick = { ended?: boolean; removed?: boolean; hearts: number; title: string; host: string; signals: Signal[]; count: number; kids: string[]; parent: string | null; viewers: { id: string; name: string }[]; messages: Said[]; gone: string[]; chat: boolean; slow: number; audience: string; held: boolean };
export const rpc = async <T,>(name: string, args: Record<string, unknown>) => { const { data, error } = await db!.rpc(name, args); if (error) throw new Error(error.message); return data as T; };
// Asks for the relay. With it, everything goes through Cloudflare and nobody can see anyone's internet address.
// If the relay is switched on but isn't answering, nothing connects. It never falls back to showing addresses.
let pass: { at: number; servers: RTCIceServer[] | null } | null = null, asking: Promise<void> | null = null;
export async function secure() {
  if (pass && Date.now() - pass.at < (pass.servers ? 4 * 36e5 : 60000)) return;
  asking ??= (async () => { try { const { data, error } = await db!.functions.invoke("relay", { body: {} }), x = data as { iceServers?: RTCIceServer[]; off?: boolean; error?: string } | null; if (error || !x || x.error || (!x.off && !x.iceServers)) throw new Error(x?.error ?? "The safe connection isn’t working right now. Trying again…"); pass = { at: Date.now(), servers: x.iceServers ?? null }; } finally { asking = null; } })();
  return asking;
}
export const connection = () => new RTCPeerConnection(pass?.servers ? { iceServers: pass.servers, iceTransportPolicy: "relay" } : { iceServers: [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }] });
export type Safety = { relay: boolean; paused: boolean; lives: { id: string; title: string; host: string; held: boolean; count: number; reports: number }[] };
// Waits for the connection details so each side only has to send one message.
export const settled = (pc: RTCPeerConnection) => new Promise<void>((ok) => { if (pc.iceGatheringState === "complete") return ok(); const t = setTimeout(ok, 2500); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); });
const send = (live: string, who: string, data: Signal["data"]) => rpc("live_signal", { l: live, who, data });

// Sends the video on to a few people. The host has one of these, and so does anyone watching who passes it on.
export function hosting(live: string, first: MediaStream) {
  let stream = first; const peers = new Map<string, { id: string; pc: RTCPeerConnection; at: number }>();
  const drop = (who: string) => { peers.get(who)?.pc.close(); peers.delete(who); };
  // Shares about 5 Mbps between everyone, and sends a smaller picture once there are more than three.
  const tune = () => peers.forEach(({ pc }) => pc.getSenders().forEach((x) => { const p = x.getParameters(); if (!x.track || !p.encodings?.[0]) return; if (x.track.kind === "video") Object.assign(p.encodings[0], { maxBitrate: Math.min(900_000, 5_000_000 / peers.size), scaleResolutionDownBy: peers.size > 3 ? 1.5 : 1 }); else p.encodings[0].maxBitrate = 128_000; x.setParameters(p).catch(() => {}); }));
  const swap = async (track: MediaStreamTrack) => { for (const { pc } of Array.from(peers.values())) await pc.getSenders().find((x) => x.track?.kind === track.kind)?.replaceTrack(track).catch(() => {}); };
  return {
    async handle(list: Signal[]) {
      for (const s of list) try {
        if (s.data.type === "bye") drop(s.from);
        if (s.data.type === "hello") {
          await secure(); drop(s.from); const pc = connection(), id = s.data.peer; peers.set(s.from, { id, pc, at: Date.now() });
          stream.getTracks().forEach((t) => pc.addTrack(t, stream));
          await pc.setLocalDescription(await pc.createOffer()); await settled(pc);
          await send(live, s.from, { peer: id, type: "offer", sdp: pc.localDescription!.sdp });
        }
        const p = peers.get(s.from); if (s.data.type === "answer" && p && p.id === s.data.peer && p.pc.signalingState === "have-local-offer") { await p.pc.setRemoteDescription({ type: "answer", sdp: s.data.sdp }); tune(); }
      } catch (e) { console.error("Live:", (e as Error).message); drop(s.from); }
    },
    // Lets go of anyone who's left or moved to someone else.
    keep(kids: string[]) { const n = peers.size; peers.forEach((p, who) => { if (!kids.includes(who) && Date.now() - p.at > 8000) drop(who); }); if (peers.size !== n) tune(); },
    // The video now comes from somewhere new. Everyone below carries on without noticing.
    async from(next: MediaStream) { stream = next; for (const t of next.getTracks()) await swap(t); },
    // While a live is on hold nothing is sent to anyone.
    hold: (on: boolean) => stream.getTracks().forEach((t) => { t.enabled = !on; }),
    swap, drop, close: () => Array.from(peers.keys()).forEach(drop),
  };
}
// How many people this device can pass the video on to.
export const gives = () => { const n = navigator as Navigator & { connection?: { saveData?: boolean; type?: string } }; return n.connection?.saveData || n.connection?.type === "cellular" ? 0 : /Mobi|Android|iPhone/i.test(n.userAgent) || (n.hardwareConcurrency ?? 4) < 4 ? 2 : 4; };
export function watching(live: string, onStream: (s: MediaStream) => void, onState: (s: string) => void) {
  let pc: RTCPeerConnection | null = null, peer = "", parent: string | null = null, bytes = 0, still = 0, tries = 0, ready = false, out: ReturnType<typeof hosting> | null = null;
  const tell = (on: boolean) => { if (on !== ready) { ready = on; rpc("live_ready", { l: live, on_: on }).catch(() => { ready = !on; }); } };
  const hello = async () => { pc?.close(); pc = null; bytes = still = 0; ready = false; peer = crypto.randomUUID(); onState(tries > 3 ? "The video can’t get through on this network. Try another Wi-Fi or a phone hotspot. Chat still works." : "Connecting to the video…"); await send(live, parent!, { peer, type: "hello" }).catch(() => {}); };
  return {
    async handle(x: Tick) {
      if (x.parent !== parent) { parent = x.parent; if (parent) await hello(); else { pc?.close(); pc = null; onState("Finding you a place…"); } }
      for (const s of x.signals) if (s.data.type === "offer") {
        if (s.data.peer !== peer || s.from !== parent) continue; await secure(); const c = (pc = connection());
        c.ontrack = (e) => { const got = e.streams[0]; onStream(got); if (out) out.from(got); else out = hosting(live, got); };
        c.onconnectionstatechange = () => { if (c !== pc) return; if (c.connectionState === "connected") { tries = 0; onState(""); } else if (/failed|disconnected/.test(c.connectionState)) { onState("Reconnecting…"); if (c.connectionState === "failed") still = 99; } };
        await c.setRemoteDescription({ type: "offer", sdp: s.data.sdp }); await c.setLocalDescription(await c.createAnswer()); await settled(c); await send(live, parent!, { peer, type: "answer", sdp: c.localDescription!.sdp });
      } else await out?.handle([s]);
      out?.keep(x.kids);
      if (!parent) return;
      // Watches that video keeps arriving. If it stops for about ten seconds, ask for someone else to get it from.
      let now = 0; if (pc) (await pc.getStats()).forEach((r) => { if (r.type === "inbound-rtp") now += r.bytesReceived ?? 0; });
      if (now > bytes) { bytes = now; still = 0; if (pc?.connectionState === "connected") tell(true); }
      else if (++still > 6) { tries++; const old = parent; await rpc("live_move", { l: live, from_: old }).catch(() => {}); parent = null; still = 0; }
    },
    close() { pc?.close(); pc = null; out?.close(); if (parent) send(live, parent, { peer, type: "bye" }).catch(() => {}); },
  };
}
