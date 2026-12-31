"use client";
import { audible, BEATS, useStudio, type Track, type Region } from "@/lib/store";

function Clip({ track, region, dim }: { track: Track; region: Region; dim: boolean }) {
  const { zoom, snap, move, commit } = useStudio();
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, x = e.clientX, start = region.start;
    let last = start;
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (ev) => {
      const next = Math.max(0, Math.min(BEATS - region.length, Math.round((start + (ev.clientX - x) / zoom) / snap) * snap));
      if (next === last) return;
      if (last === start) commit();
      last = next; move(track.id, region.id, next);
    };
    el.onlostpointercapture = () => { el.onpointermove = null; };
  };
  const wave = track.kind === "Audio" || track.kind === "Loop";
  return (
    <div onPointerDown={down} className="absolute inset-y-1 cursor-grab touch-none overflow-hidden rounded-lg border active:cursor-grabbing"
      style={{ left: region.start * zoom, width: region.length * zoom, borderColor: track.color, background: track.color + "33", opacity: dim ? 0.35 : 1 }}>
      <span className="absolute left-2 top-0.5 text-[11px]">{track.name}</span>
      <svg className="pointer-events-none absolute inset-x-0 bottom-1 h-2/3 w-full" viewBox="0 0 100 40" preserveAspectRatio="none" fill={track.color}>
        {Array.from({ length: wave ? 50 : 12 }, (_, i) => wave
          ? <rect key={i} x={i * 2} width={1.2} y={20 - (4 + ((i * 13) % 15))} height={8 + ((i * 13) % 15) * 2} />
          : <rect key={i} x={i * 8.3} width={6} y={4 + ((i * 7) % 8) * 4} height={3} />)}
      </svg>
    </div>
  );
}

export default function Timeline() {
  const { tracks, patch, zoom, position, set, playing } = useStudio();
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="relative w-max min-w-full">
        <div className="sticky top-0 z-20 flex h-8 border-b border-line bg-panel">
          <div className="sticky left-0 w-40 shrink-0 bg-panel lg:w-52" />
          <div className="relative cursor-pointer" style={{ width: BEATS * zoom }}
            onClick={(e) => { if (!playing) set({ position: (e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom }); }}>
            {Array.from({ length: BEATS / 4 }, (_, i) => <span key={i} className="absolute top-2 text-xs text-slate-500" style={{ left: i * 4 * zoom + 4 }}>{i + 1}</span>)}
          </div>
        </div>
        {tracks.map((t) => (
          <div key={t.id} className="flex h-24 border-b border-line">
            <div className="sticky left-0 z-10 w-40 shrink-0 border-r border-line bg-panel p-2 lg:w-52" style={{ boxShadow: `inset 3px 0 ${t.color}` }}>
              <div className="truncate font-medium">{t.name}</div>
              <div className="my-1 flex gap-1">
                {(["mute", "solo"] as const).map((k) => (
                  <button key={k} aria-pressed={t[k]} aria-label={`${k} ${t.name}`} onClick={() => patch(t.id, { [k]: !t[k] })}
                    className={`h-6 w-8 rounded text-xs font-bold uppercase ${t[k] ? (k === "mute" ? "bg-purple text-white" : "bg-teal text-black") : "bg-line"}`}>{k[0]}</button>
                ))}
              </div>
              <input type="range" min={0} max={1} step={0.01} value={t.volume} aria-label={`${t.name} volume`} className="w-full" onChange={(e) => patch(t.id, { volume: +e.target.value })} />
            </div>
            <div className="relative" style={{ width: BEATS * zoom, backgroundImage: "linear-gradient(90deg,#242636 1px,transparent 1px)", backgroundSize: `${zoom}px 100%` }}>
              {t.regions.map((r) => <Clip key={r.id} track={t} region={r} dim={!audible(t, tracks)} />)}
            </div>
          </div>
        ))}
        {!tracks.length && <p className="p-10 text-slate-400">No tracks yet. Choose “Add track” to start.</p>}
        <div className="pointer-events-none absolute inset-y-0 ml-40 w-px bg-teal lg:ml-52" style={{ left: position * zoom }} />
      </div>
    </div>
  );
}
