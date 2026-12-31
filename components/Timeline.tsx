"use client";
import { useEffect, useState } from "react";
import { bufferOf } from "@/lib/engine";
import * as clips from "@/lib/clips";
import { audible, BEATS, useStudio, type Track, type Region } from "@/lib/store";

export const db = (v: number) => (v > 0 ? (20 * Math.log10(v)).toFixed(1) : "-∞");
const HEAD = 224;

function Wave({ track, r }: { track: Track; r: Region }) {
  const { bpm } = useStudio();
  const buf = bufferOf(r.buf ?? track.id), n = Math.min(400, Math.max(8, Math.round(r.length * 4)));
  const data = buf?.getChannelData(0), p = track.pattern;
  if (p) {
    const w = r.length * 4, ps = p.notes.map((x) => x.p), lo = Math.min(...ps), span = Math.max(1, Math.max(...ps) - lo), first = -(((r.offset ?? 0) * 4) % p.len);
    if (p.part === "fx") return <svg className="pointer-events-none h-full w-full" viewBox="0 0 10 10" preserveAspectRatio="none" fill={track.color}><path d="M0 9 L10 1 V9Z" /></svg>;
    return <svg className="pointer-events-none h-full w-full" viewBox={`0 0 ${w} 60`} preserveAspectRatio="none" fill={track.color}>{Array.from({ length: Math.ceil((w - first) / p.len) }, (_, i) => p.notes.map((x, j) => { const at = first + i * p.len + x.s; return at >= 0 && at < w && <rect key={`${i}-${j}`} x={at} width={Math.max(0.5, Math.min(x.l, w - at) - 0.2)} y={50 - ((x.p - lo) / span) * 42} height={5} />; }))}</svg>;
  }
  if (!buf && (track.kind === "MIDI" || track.kind === "Instrument")) {
    const notes = Math.max(2, Math.round(r.length / 6));
    return (
      <svg className="pointer-events-none h-full w-full" viewBox={`0 0 ${notes * 10} 60`} preserveAspectRatio="none" fill={track.color}>
        {Array.from({ length: notes }, (_, i) => <rect key={i} x={i * 10} width={9} y={8 + ((i * 7) % 5) * 9} height={7} />)}
      </svg>
    );
  }
  return (
    <svg className="pointer-events-none h-full w-full" viewBox={`0 0 ${n} 60`} preserveAspectRatio="none" fill={track.color}>
      {Array.from({ length: n }, (_, i) => {
        let h = 4 + Math.abs(Math.sin(i * 0.8) * Math.sin(i * 2.3)) * 40;
        if (buf && data) {
          let at = Math.floor((((r.offset ?? 0) + (i * r.length) / n) * 60 / bpm) * buf.sampleRate), peak = 0;
          if (r.loop) at %= buf.length;
          for (let j = 0; j < 2000; j += 20) peak = Math.max(peak, Math.abs(data[at + j] ?? 0));
          h = 1 + peak * 56;
        }
        return <rect key={i} x={i} width={0.7} y={30 - h / 2} height={h} />;
      })}
    </svg>
  );
}

function Clip({ track, r, dim }: { track: Track; r: Region; dim: boolean }) {
  const { zoom, snap } = useStudio();
  const selected = clips.useSelection((s) => s.id === r.id);
  const [drag, setDrag] = useState<Region | null>(null);
  const v = drag ?? r;
  const down = (mode: "move" | "start" | "end") => (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    clips.useSelection.setState({ id: r.id });
    const x = e.clientX, grid = (b: number) => (snap ? Math.round(b / snap) * snap : b);
    const source = { ...r, buf: r.buf ?? (track.kind === "Audio" ? track.id : undefined) };
    let next: Region = source, moved = false;
    const move = (ev: PointerEvent) => {
      const d = (ev.clientX - x) / zoom;
      if (Math.abs(ev.clientX - x) > 3 || mode === "move") moved = true;
      if (mode === "move") next = { ...source, start: Math.max(0, Math.min(BEATS - r.length, grid(r.start + d))) };
      else if (mode === "end") next = { ...source, length: Math.max(0.25, Math.min(BEATS - r.start, grid(r.start + r.length + d) - r.start)) };
      else {
        const off = r.offset ?? 0;
        const start = Math.max(0, r.loop ? 0 : r.start - off, Math.min(r.start + r.length - 0.25, grid(r.start + d)));
        const len = bufferOf(source.buf ?? track.id);
        const wrap = len ? (len.duration * useStudio.getState().bpm) / 60 : BEATS;
        next = { ...source, start, length: r.start + r.length - start, offset: r.loop ? ((off + start - r.start) % wrap + wrap) % wrap : off + start - r.start };
      }
      setDrag(next);
    };
    const up = (ev: PointerEvent) => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      setDrag(null);
      const lane = document.elementsFromPoint(ev.clientX, ev.clientY).find((el) => el.hasAttribute("data-track"));
      const to = mode === "move" ? lane?.getAttribute("data-track") ?? track.id : track.id;
      if (ev.type === "pointerup" && moved && (to !== track.id || next.start !== r.start || next.length !== r.length)) clips.place(track.id, to, next);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  };
  return (
    <div data-clip={track.name} onPointerDown={down("move")} className={`absolute inset-y-1 cursor-grab touch-none overflow-hidden rounded-md border ${selected ? "z-10 ring-2 ring-white" : ""}`}
      style={{ left: v.start * zoom, width: v.length * zoom, borderColor: track.color, background: track.color + "40", opacity: dim ? 0.35 : 1 }}>
      <Wave track={track} r={v} />
      {v.loop && <span className="pointer-events-none absolute left-2 top-0 text-xs">⟲ loop</span>}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${v.length} 1`} preserveAspectRatio="none" stroke="white" fill="none">
        <path vectorEffect="non-scaling-stroke" d={`M0 ${v.fadeIn ? 1 : 0} L${v.fadeIn ?? 0} 0 M${v.length - (v.fadeOut ?? 0)} 0 L${v.length} ${v.fadeOut ? 1 : 0}`} />
      </svg>
      <div aria-label="Trim start" onPointerDown={down("start")} className="absolute inset-y-0 left-0 w-2 cursor-ew-resize bg-white/30" />
      <div aria-label="Trim end" onPointerDown={down("end")} className="absolute inset-y-0 right-0 w-2 cursor-ew-resize bg-white/30" />
    </div>
  );
}

function Toolbar() {
  const s = useStudio(), id = clips.useSelection((x) => x.id);
  const r = s.tracks.flatMap((t) => t.regions).find((x) => x.id === id);
  const tools: [string, () => void][] = [["Split", clips.split], ["Duplicate", () => clips.repeat(1)], ["Repeat ×4", () => clips.repeat(4)], ["Copy", clips.copy], ["Join", clips.join], ["Delete", clips.remove]];
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line px-2 py-1 text-xs">
      {tools.map(([n, f]) => <button key={n} disabled={!r} onClick={f} className="chip disabled:opacity-40">{n}</button>)}
      <button onClick={clips.paste} className="chip">Paste</button>
      {r && <>
        <button aria-pressed={!!r.loop} onClick={() => clips.update({ loop: !r.loop })} className={`chip ${r.loop ? "!bg-purple" : ""}`}>Loop clip</button>
        {([["Volume", "gain", 2, r.gain ?? 1], ["Fade in", "fadeIn", Math.min(8, r.length), r.fadeIn ?? 0], ["Fade out", "fadeOut", Math.min(8, r.length), r.fadeOut ?? 0]] as const).map(([n, k, max, v]) =>
          <label key={n} className="flex items-center gap-1">{n}<input key={r.id + v} type="range" min={0} max={max} step={0.05} defaultValue={v} onPointerUp={(e) => clips.update({ [k]: +e.currentTarget.value })} onKeyUp={(e) => clips.update({ [k]: +e.currentTarget.value })} className="w-20" /></label>)}
      </>}
      <label className="ml-auto flex items-center gap-1">Snap<select value={s.snap} onChange={(e) => s.set({ snap: +e.target.value })} className="rounded bg-line"><option value={0}>Off</option><option value={0.25}>1/16</option><option value={1}>Beat</option><option value={4}>Bar</option></select></label>
      <label className="flex items-center gap-1">Zoom<input type="range" min={6} max={80} value={s.zoom} onChange={(e) => s.set({ zoom: +e.target.value })} className="w-20" /></label>
      <label className="flex items-center gap-1">Height<input type="range" min={72} max={160} value={s.laneHeight} onChange={(e) => s.set({ laneHeight: +e.target.value })} className="w-16" /></label>
    </div>
  );
}

export default function Timeline({ onSeek }: { onSeek: (beat: number) => void }) {
  const { tracks, patch, removeTrack, position, zoom, bpm, laneHeight } = useStudio();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,textarea,select")) return;
      const cmd = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
      const run = cmd ? { c: clips.copy, v: clips.paste, d: () => clips.repeat(1), z: () => useStudio.getState()[e.shiftKey ? "redo" : "undo"](), j: clips.join }[k] : { s: clips.split, delete: clips.remove, backspace: clips.remove }[k];
      if (run) { e.preventDefault(); run(); }
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, []);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Toolbar />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="relative" style={{ width: HEAD + BEATS * zoom }}>
          <div className="sticky top-0 z-30 flex h-9 bg-[#140f26]">
            <div className="sticky left-0 z-10 shrink-0 bg-[#140f26]" style={{ width: HEAD }} />
            <div className="relative flex-1 cursor-pointer" onClick={(e) => onSeek((e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom)}>
              {Array.from({ length: BEATS }, (_, i) => i % 4 === 0
                ? <span key={i} className="absolute top-0 border-l border-slate-500 pl-1 text-xs" style={{ left: i * zoom }}>{zoom > 9 || i % 16 === 0 ? i / 4 + 1 : ""}<small className="block text-[9px] text-slate-500">{zoom > 9 || i % 16 === 0 ? `${((i * 60) / bpm).toFixed(1)}s` : ""}</small></span>
                : zoom > 14 && <span key={i} className="absolute bottom-0 h-2 border-l border-slate-700" style={{ left: i * zoom }} />)}
            </div>
          </div>
          {tracks.map((t) => (
            <div key={t.id} className="mb-1 flex" style={{ height: laneHeight }}>
              <div className="sticky left-0 z-20 shrink-0 overflow-hidden border-l-4 bg-[#1a1330] px-2 py-1" style={{ width: HEAD, borderColor: t.color }}>
                <div className="flex gap-1">
                  <input aria-label={`Name of ${t.name}`} value={t.name} onChange={(e) => patch(t.id, { name: e.target.value })} className="min-w-0 flex-1 bg-transparent font-bold" />
                  <button aria-label={`Duplicate ${t.name}`} title="Duplicate track" onClick={() => clips.duplicateTrack(t.id)}>⧉</button>
                  <button aria-label={`Delete ${t.name}`} title="Delete track" onClick={() => removeTrack(t.id)} className="hover:text-red-400">✕</button>
                </div>
                <div className="my-1 flex gap-2 text-xs">{(["mute", "solo"] as const).map((k) => <button key={k} aria-pressed={t[k]} aria-label={`${k} ${t.name}`} onClick={() => patch(t.id, { [k]: !t[k] })} className={`chip !py-0 capitalize ${t[k] ? "!bg-purple" : ""}`}>{k}</button>)}</div>
                <div className="flex items-center gap-2 text-xs"><span className="w-14">{db(t.volume)} dB</span><input type="range" min={0} max={1} step={0.01} value={t.volume} aria-label={`${t.name} volume`} onChange={(e) => patch(t.id, { volume: +e.target.value })} className="min-w-0 flex-1" style={{ accentColor: t.color }} /></div>
              </div>
              <div data-track={t.id} className="relative flex-1" style={{ backgroundImage: "linear-gradient(90deg,#3b2a6399 1px,transparent 1px)", backgroundSize: `${zoom * 4}px 100%` }}>
                {t.regions.map((r) => <Clip key={r.id} track={t} r={r} dim={!audible(t, tracks)} />)}
              </div>
            </div>
          ))}
          <div className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-purple" style={{ left: HEAD + position * zoom }} />
        </div>
      </div>
    </div>
  );
}
