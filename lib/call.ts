import { connection, rpc, secure, settled } from "./live";
export type Other = { id: string; name: string; avatar: string };
type Say = { type: "offer" | "answer" | "state"; sdp?: string; cam?: boolean; mic?: boolean };
export type Beat = { status: "ringing" | "on" | "over"; how: string; signals: Say[] };
// Asks the call screen, which is open on every page, to ring someone.
export const ring = (who: Other, camera: boolean) => dispatchEvent(new CustomEvent("musi-call", { detail: { who, camera } }));
const VIDEO = (face: "user" | "environment") => ({ facingMode: face, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } });
// The microphone, plus the camera if they want it. If the camera won't start, the call goes ahead with sound.
export async function devices(camera: boolean) { const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }; if (camera) try { return await navigator.mediaDevices.getUserMedia({ audio, video: VIDEO("user") }); } catch {} return navigator.mediaDevices.getUserMedia({ audio }); }
// One connection between two people. The caller makes the offers.
export async function talk(id: string, first: boolean, mine: MediaStream, on: { stream: (s: MediaStream) => void; state: (s: RTCPeerConnectionState) => void; other: (s: { cam: boolean; mic: boolean }) => void }) {
  await secure(); const pc = connection(), got = new MediaStream(), find = (k: string) => mine.getTracks().find((t) => t.kind === k) ?? null, send = (data: Say) => rpc("call_signal", { c: id, data }); let face: "user" | "environment" = "user", shut = false, sent = 0;
  pc.ontrack = (e) => { got.getTracks().filter((t) => t.kind === e.track.kind).forEach((t) => got.removeTrack(t)); got.addTrack(e.track); on.stream(got); };
  const put = (k: string) => pc.getTransceivers().find((t) => t.receiver.track.kind === k)?.sender.replaceTrack(find(k));
  const say = () => send({ type: "state", cam: !!find("video"), mic: !!find("audio")?.enabled }).catch(() => {});
  const offer = async (iceRestart = false) => { sent = Date.now(); await pc.setLocalDescription(await pc.createOffer({ iceRestart })); await settled(pc); if (!shut) await send({ type: "offer", sdp: pc.localDescription!.sdp }); };
  pc.onconnectionstatechange = () => { if (shut) return; on.state(pc.connectionState); if (pc.connectionState === "failed" && first) offer(true).catch(() => {}); if (pc.connectionState === "connected") pc.getSenders().forEach((x) => { const p = x.getParameters(); if (x.track?.kind === "video" && p.encodings?.[0]) { p.encodings[0].maxBitrate = 1_500_000; x.setParameters(p).catch(() => {}); } }); };
  return {
    async start() { if (first) { for (const k of ["audio", "video"]) pc.addTransceiver(k, { direction: "sendrecv" }); await put("audio"); await put("video"); await offer(); } await say(); },
    async handle(list: Say[]) {
      for (const s of list) if (s.type === "state") on.other({ cam: !!s.cam, mic: !!s.mic });
        else if (s.type === "offer" && !first) { await pc.setRemoteDescription({ type: "offer", sdp: s.sdp }); pc.getTransceivers().forEach((t) => { t.direction = "sendrecv"; }); await put("audio"); await put("video"); await pc.setLocalDescription(await pc.createAnswer()); await settled(pc); await send({ type: "answer", sdp: pc.localDescription!.sdp }); }
        else if (s.type === "answer" && first && pc.signalingState === "have-local-offer") await pc.setRemoteDescription({ type: "answer", sdp: s.sdp });
      if (first && pc.connectionState !== "connected" && sent && Date.now() - sent > 15000 && pc.signalingState === "stable") await offer(true);
    },
    async mic(live: boolean) { const t = find("audio"); if (t) t.enabled = live; await say(); },
    async camera(live: boolean) { const old = find("video"); if (old) { old.stop(); mine.removeTrack(old); } if (live) mine.addTrack((await navigator.mediaDevices.getUserMedia({ video: VIDEO(face) })).getVideoTracks()[0]); await put("video"); await say(); },
    async flip() { face = face === "user" ? "environment" : "user"; await this.camera(true); return face; },
    close() { shut = true; pc.close(); mine.getTracks().forEach((t) => t.stop()); },
  };
}
// A soft ring, made here so there's no sound file to load.
export function ringing(loud: boolean) {
  let ctx: AudioContext | null = null; const beep = () => { try { ctx ??= new AudioContext(); const t = ctx.currentTime; [0, 0.18, 0.36].slice(0, loud ? 3 : 1).forEach((d, i) => { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.frequency.value = loud ? [659, 831, 988][i] : 440; o.connect(g).connect(ctx!.destination); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(loud ? 0.16 : 0.05, t + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d + (loud ? 0.5 : 1)); o.start(t + d); o.stop(t + d + 1.1); }); } catch {} };
  beep(); const t = setInterval(beep, loud ? 2000 : 3000); return () => { clearInterval(t); ctx?.close().catch(() => {}); };
}
