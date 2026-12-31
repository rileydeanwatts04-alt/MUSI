import { connection, secure, settled } from "./live";
import { listen, sound, type Face, type Tune } from "./sing";
import { call } from "./explore";
export type Tick = { ended?: boolean; removed?: boolean; title: string; host: string; me: string; audience: string; song: Tune | null; singers: string[]; turn: number | null; wait: number | null; signals: { from: string; data: Sig }[]; people: Face[]; queue: { id: string; song: Tune; singers: string[] }[] };
type Sig = { type: "offer" | "answer"; peer: string; sdp: string };
type Peer = { id: string; mine: boolean; at: number; pc: RTCPeerConnection; dc: RTCDataChannel; mic: GainNode; pass: GainNode; ear: GainNode; src: MediaStreamAudioSourceNode | null; tag: HTMLAudioElement | null; level: number; t: number | null; got: number };
// A sing room. Everyone has their own copy of the video. The first singer sings to it, and their voice goes to the next singer, who sings on top
// of what they hear and passes both on. So by the time it reaches everyone listening, all the singers are in time with each other.
export async function join(room: string, phones: boolean, hear: { react: (who: string, what: string) => void }) {
  const c = sound(); let stream = await listen(phones), mic = c.createMediaStreamSource(stream), muted = false, first = true, me = "", song = "", singers: string[] = [], now: () => number | null = () => null, over = false; const voice = c.createGain(), look = c.createAnalyser(), peers = new Map<string, Peer>(), buf = new Float32Array(512), seen = new Map<string, number>(); look.fftSize = 512; mic.connect(voice); voice.connect(look);
  const send = (who: string, data: Sig) => call("sing_signal", { r: room, who, data }), set = (g: GainNode, v: number) => g.gain.setTargetAtTime(v, c.currentTime, 0.03);
  const drop = (who: string) => { const p = peers.get(who); if (!p) return; peers.delete(who); p.pc.close(); p.mic.disconnect(); p.pass.disconnect(); p.ear.disconnect(); p.src?.disconnect(); if (p.tag) p.tag.srcObject = null; };
  const make = (who: string, id: string, mine: boolean) => {
    drop(who); const pc = connection(), out = c.createMediaStreamDestination(), p: Peer = { id, mine, at: Date.now(), pc, dc: pc.createDataChannel("sing", { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }), mic: c.createGain(), pass: c.createGain(), ear: c.createGain(), src: null, tag: null, level: 0, t: null, got: 0 };
    p.mic.gain.value = p.pass.gain.value = p.ear.gain.value = 0; voice.connect(p.mic); p.mic.connect(out); p.pass.connect(out); p.ear.connect(c.destination); out.stream.getAudioTracks().forEach((t) => pc.addTrack(t, out.stream));
    // The browser only lets sound through once it's also given to a player, so this one is silent.
    pc.ontrack = (e) => { p.tag = new Audio(); p.tag.muted = true; p.tag.srcObject = e.streams[0]; p.tag.play().catch(() => {}); p.src?.disconnect(); p.src = c.createMediaStreamSource(e.streams[0]); p.src.connect(p.ear); route(); };
    p.dc.onmessage = (e) => { try { const d = JSON.parse(String(e.data).slice(0, 300)); if (typeof d.r === "string") return hear.react(who, d.r.slice(0, 4)); p.level = Number(d.v) || 0; p.t = typeof d.t === "number" && Number.isFinite(d.t) ? d.t : null; p.got = Date.now(); } catch {} };
    pc.onconnectionstatechange = () => { if (pc.connectionState === "failed" && peers.get(who) === p) { drop(who); seen.set(who, Date.now() - 6000); } }; peers.set(who, p); return p; };
  const talk = async (sender: RTCPeerConnection) => { for (const s of sender.getSenders()) { const p = s.getParameters(); if (p.encodings?.[0]) { p.encodings[0].maxBitrate = 96_000; await s.setParameters(p).catch(() => {}); } } };
  // Stereo music settings, so voices don't sound like a phone call.
  const rich = (sdp: string) => sdp.replace(/(a=fmtp:\d+ [^\r\n]*useinbandfec=1)/g, "$1;maxaveragebitrate=96000");
  const offer = async (who: string) => { await secure(); const p = make(who, crypto.randomUUID(), true); await p.pc.setLocalDescription(await p.pc.createOffer()); await settled(p.pc); if (peers.get(who) === p) await send(who, { type: "offer", peer: p.id, sdp: rich(p.pc.localDescription!.sdp) }); };
  const route = () => {
    const k = singers.length, i = singers.indexOf(me), up = i > 0 ? singers[i - 1] : "", last = singers[k - 1];
    peers.forEach((p, who) => {
      const j = singers.indexOf(who); let m = 0, r = 0, e = 0;
      if (!song) { m = 1; e = 1; }
      else if (i < 0) e = who === last ? 1 : 0;
      else { m = j === i + 1 || (j >= 0 && j < i) || (i === k - 1 && j < 0) ? 1 : 0; r = i > 0 && (j === i + 1 || (i === k - 1 && j < 0)) ? 1 : 0; e = who === up ? 1 : j > i ? 0.45 : 0; }
      set(p.mic, m); set(p.ear, e); peers.forEach((q, from) => { if (!q.src) return; try { q.src.disconnect(p.pass); } catch {} if (r && from === up) q.src.connect(p.pass); }); set(p.pass, r); }); };
  const level = () => { look.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; return Math.sqrt(e / buf.length); };
  const beat = setInterval(() => { const v = muted || (song && !singers.includes(me)) ? 0 : Math.round(level() * 1000) / 1000, m = JSON.stringify({ v, t: song ? now() : null }); peers.forEach((p) => { if (p.dc.readyState === "open") p.dc.send(m); }); }, 100);
  return {
    async handle(x: Tick) {
      me = x.me; const here = new Set(x.people.map((p) => p.id)), was = song + singers.join(); peers.forEach((_, who) => { if (!here.has(who)) drop(who); }); song = x.song?.video ?? ""; singers = x.singers.filter((s) => here.has(s));
      for (const s of x.signals) try {
        if (s.data.type === "offer") { const old = peers.get(s.from); if (old?.mine && old.pc.signalingState === "have-local-offer" && me < s.from) continue; await secure(); const p = make(s.from, s.data.peer, false); await p.pc.setRemoteDescription({ type: "offer", sdp: s.data.sdp }); await p.pc.setLocalDescription(await p.pc.createAnswer()); await settled(p.pc); await send(s.from, { type: "answer", peer: p.id, sdp: rich(p.pc.localDescription!.sdp) }); talk(p.pc); }
        else { const p = peers.get(s.from); if (p && p.id === s.data.peer && p.pc.signalingState === "have-local-offer") { await p.pc.setRemoteDescription({ type: "answer", sdp: s.data.sdp }); talk(p.pc); } }
      } catch (e) { console.error("Sing room:", (e as Error).message); drop(s.from); }
      // Whoever comes in connects to everyone already here. If someone still isn't connected after a while, try again.
      for (const p of x.people) if (p.id !== me) { const q = peers.get(p.id), stuck = q && q.pc.connectionState !== "connected" && Date.now() - q.at > 15000; if (first || stuck || (!q && Date.now() - (seen.get(p.id) ?? (seen.set(p.id, Date.now()), Date.now())) > 9000 && me < p.id)) await offer(p.id).catch((e) => { if (first) throw e; }); }
      first = false; if (was !== song + singers.join() || x.signals.length) route();
    },
    clock(f: () => number | null) { now = f; },
    // Where the video should be on this device, so it lines up with the voice arriving here.
    due() { const i = singers.indexOf(me), lead = i > 0 ? singers[i - 1] : i < 0 ? singers[singers.length - 1] : "", p = lead ? peers.get(lead) : null; if (!p || p.t === null || Date.now() - p.got > 1500) return null; return p.t + (Date.now() - p.got) / 1000 - 0.13; },
    leads: () => singers[0] === me, level: (who: string) => (who === me ? (muted ? 0 : level()) : peers.get(who)?.level ?? 0), linked: (who: string) => who === me || peers.get(who)?.pc.connectionState === "connected",
    mute(on: boolean) { muted = on; stream.getTracks().forEach((t) => { t.enabled = !on; }); }, react(what: string) { peers.forEach((p) => { if (p.dc.readyState === "open") p.dc.send(JSON.stringify({ r: what })); }); },
    async phones(on: boolean) { const next = await listen(on); if (over) return next.getTracks().forEach((t) => t.stop()); mic.disconnect(); stream.getTracks().forEach((t) => t.stop()); stream = next; stream.getTracks().forEach((t) => { t.enabled = !muted; }); mic = c.createMediaStreamSource(stream); mic.connect(voice); },
    close() { over = true; clearInterval(beat); Array.from(peers.keys()).forEach(drop); stream.getTracks().forEach((t) => t.stop()); mic.disconnect(); voice.disconnect(); },
  };
}
