"use client";
import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { ask, EXAMPLES, type Suggestion } from "@/lib/coproducer";
import { audition, pause, play } from "@/lib/engine";
import { evolve, KEYS, keyName, makeTrack, parseKey, PRESETS, type Part } from "@/lib/music";
import { current } from "@/lib/shared";
import { useStudio, type Track } from "@/lib/store";

const box = "glass space-y-3 p-3";
export default function CoProducer() {
  const s = useStudio(), [text, setText] = useState(""), [idea, setIdea] = useState<Suggestion | null>(null), [note, setNote] = useState(""), [versions, setVersions] = useState<Track[][]>([]), [hearing, setHearing] = useState(-1), before = useRef<ReturnType<typeof current> | null>(null), [trying, setTrying] = useState(false), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { setIdea(null); setTrying(false); setVersions([]); before.current = null; }, [s.id]);
  const put = (b: { bpm: number; tracks: Track[]; music: ReturnType<typeof current>["music"]; fx: ReturnType<typeof current>["fx"] }) => { useStudio.setState({ bpm: b.bpm, tracks: b.tracks, music: b.music, ...b.fx }); };
  const send = (q: string) => { if (!q.trim()) return; if (trying) drop(); const now = current(), r = ask(q, now); setText(""); if (typeof r === "string") { setIdea(null); setNote(r); } else { setNote(""); setIdea(r); } };
  const hear = () => { const now = current(); before.current = now; s.commit(); put({ bpm: idea!.next.bpm ?? now.bpm, tracks: idea!.next.tracks ?? now.tracks, music: idea!.next.music ?? now.music, fx: { ...now.fx, ...idea!.next.fx } }); setTrying(true); play(); };
  const keep = () => { if (!trying) { hear(); pause(); } setTrying(false); setIdea(null); setNote("Kept. Undo works if you change your mind."); };
  const drop = () => { if (trying && before.current) { pause(); put(before.current); } setTrying(false); setIdea(null); setNote(""); };
  const listen = async (i: number) => { clearTimeout(timer.current); if (hearing === i) { pause(); return setHearing(-1); } const c = current(), sec = await audition({ ...c, tracks: versions[i] }); setHearing(i); timer.current = window.setTimeout(() => setHearing(-1), sec * 1000); };
  const end = Math.max(32, ...s.tracks.flatMap((t) => t.regions.map((r) => r.start + r.length))), music = s.music ?? { genre: "Trap", root: 0, minor: true };
  return (<>
    <section className={box}><h2 className="flex items-center gap-2 font-semibold"><Sparkles size={17} className="text-purple" />Co-Producer</h2>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2"><input aria-label="Ask for a change" placeholder="Make the drums more aggressive" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-line px-3" /><button className="rounded-xl bg-purple px-3 font-semibold">Ask</button></form>
      <p aria-live="polite" className="text-purple empty:hidden">{note}</p>
      {idea && <div className="space-y-2 rounded-2xl bg-purple/20 p-3"><p>{idea.say}</p><div className="flex flex-wrap gap-2">{!trying && <button className="chip !bg-purple" onClick={hear}>Hear it</button>}<button className="chip" onClick={keep}>Keep it</button><button className="chip" onClick={drop}>No thanks</button></div></div>}
      {!idea && <div className="flex flex-wrap gap-1.5">{EXAMPLES.map((x) => <button key={x} onClick={() => send(x)} className="rounded-full bg-line px-2.5 py-1 text-xs">{x}</button>)}</div>}</section>
    <section className={box}><div className="flex items-center justify-between"><h2 className="font-semibold">Evolve</h2><button disabled={!s.tracks.some((t) => t.pattern)} className="chip !bg-purple disabled:opacity-40" onClick={() => { const n = Math.floor(Math.random() * 9000) + 1; setVersions([0, 1, 2].map((i) => evolve(s.tracks, music, n + i))); }}>{versions.length ? "Three more" : "Make 3 variations"}</button></div>
      <p className="text-xs text-slate-400">New parts in the same key, tempo and sounds.</p>
      {versions.map((v, i) => <div key={i} className="flex items-center gap-2"><b className="mr-auto">Version {"ABC"[i]}</b><button className="chip" onClick={() => listen(i)}>{hearing === i ? "Stop" : "Hear"}</button><button className="chip" onClick={() => { pause(); setHearing(-1); s.commit(); useStudio.setState({ tracks: v }); setVersions([]); setNote("New version in. Undo brings the old one back."); }}>Use</button></div>)}</section>
    <section className={box}><h2 className="font-semibold">Key and parts</h2>
      <div className="flex gap-2"><select aria-label="Style" value={music.genre} onChange={(e) => useStudio.setState({ music: { ...music, genre: e.target.value } })} className="min-w-0 flex-1 rounded-xl bg-line px-2">{PRESETS.map((p) => <option key={p.genre}>{p.genre}</option>)}</select>
        <select aria-label="Key" value={keyName(music)} onChange={(e) => useStudio.setState({ music: { ...music, ...parseKey(e.target.value) } })} className="min-w-0 flex-1 rounded-xl bg-line px-2">{["minor", "major"].flatMap((q) => KEYS.map((k) => <option key={k + q}>{k} {q}</option>))}</select></div>
      <p className="text-xs text-slate-400">New parts follow this style and key.</p>
      <div className="flex flex-wrap gap-2">{([["drums", "Drums"], ["bass", "Bass"], ["chords", "Chords"], ["melody", "Melody"], ["counter", "Counter-melody"]] as [Part, string][]).map(([k, n]) => <button key={k} className="chip" onClick={() => { s.commit(); useStudio.setState({ tracks: [...useStudio.getState().tracks, makeTrack(k, music, Math.floor(Math.random() * 9000) + 1, [[0, end]])] }); }}>+ {n}</button>)}</div></section>
  </>);
}
