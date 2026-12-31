import { db } from "./supabase";
type Signal = { from: string; data: { peer: string; type: "hello" | "offer" | "answer" | "bye"; sdp?: string } };
export type Said = { id: string; name: string; author: string; body: string; at: string };
export type Tick = { ended?: boolean; removed?: boolean; hearts: number; title: string; host: string; signals: Signal[]; viewers: { id: string; name: string }[]; messages: Said[] };
export const rpc = async <T,>(name: string, args: Record<string, unknown>) => { const { data, error } = await db!.rpc(name, args); if (error) throw new Error(error.message); return data as T; };
const connection = () => new RTCPeerConnection({ iceServers: [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }] });
// Waits for the connection details so each side only has to send one message.
const settled = (pc: RTCPeerConnection) => new Promise<void>((ok) => { if (pc.iceGatheringState === "complete") return ok(); const t = setTimeout(ok, 2500); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); });
const send = (live: string, who: string, data: Signal["data"]) => rpc("live_signal", { l: live, who, data });

// The host holds one direct connection to each viewer.
export function hosting(live: string, stream: MediaStream) {
  const peers = new Map<string, { id: string; pc: RTCPeerConnection }>();
  const drop = (who: string) => { peers.get(who)?.pc.close(); peers.delete(who); };
  return {
    async handle(list: Signal[]) {
      for (const s of list) try {
        if (s.data.type === "bye") drop(s.from);
        if (s.data.type === "hello") {
          drop(s.from); const pc = connection(), id = s.data.peer; peers.set(s.from, { id, pc });
          stream.getTracks().forEach((t) => pc.addTrack(t, stream));
          await pc.setLocalDescription(await pc.createOffer()); await settled(pc);
          for (const x of pc.getSenders()) { const p = x.getParameters(); if (x.track && p.encodings?.[0]) { p.encodings[0].maxBitrate = x.track.kind === "video" ? 900_000 : 128_000; await x.setParameters(p).catch(() => {}); } }
          await send(live, s.from, { peer: id, type: "offer", sdp: pc.localDescription!.sdp });
        }
        const p = peers.get(s.from); if (s.data.type === "answer" && p && p.id === s.data.peer && p.pc.signalingState === "have-local-offer") await p.pc.setRemoteDescription({ type: "answer", sdp: s.data.sdp });
      } catch (e) { console.error("Live:", (e as Error).message); drop(s.from); }
    },
    async swap(track: MediaStreamTrack) { for (const { pc } of Array.from(peers.values())) await pc.getSenders().find((x) => x.track?.kind === track.kind)?.replaceTrack(track); },
    drop, close: () => Array.from(peers.keys()).forEach(drop),
  };
}
export function watching(live: string, host: string, onStream: (s: MediaStream) => void, onState: (s: RTCPeerConnectionState) => void) {
  let pc: RTCPeerConnection | null = null, peer = "";
  const hello = async () => { pc?.close(); pc = null; peer = crypto.randomUUID(); onState("connecting"); await send(live, host, { peer, type: "hello" }); };
  return {
    hello, connected: () => pc?.connectionState === "connected",
    async handle(list: Signal[]) {
      for (const s of list) if (s.data.type === "offer" && s.data.peer === peer) {
        const c = (pc = connection()); c.ontrack = (e) => onStream(e.streams[0]); c.onconnectionstatechange = () => { if (c === pc) onState(c.connectionState); };
        await c.setRemoteDescription({ type: "offer", sdp: s.data.sdp }); await c.setLocalDescription(await c.createAnswer()); await settled(c); await send(live, host, { peer, type: "answer", sdp: c.localDescription!.sdp });
      }
    },
    close() { pc?.close(); pc = null; send(live, host, { peer, type: "bye" }).catch(() => {}); },
  };
}
