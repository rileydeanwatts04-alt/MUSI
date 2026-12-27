"use client";
import { Drum, Guitar, Mic, Music, Piano } from "lucide-react";
import { audible, BEATS, useStudio, type Track, type Region } from "@/lib/store";

export const db = (v: number) => (v > 0 ? (20 * Math.log10(v)).toFixed(1) : "-∞");
const icons: Record<string, typeof Music> = { Drums: Drum, Bass: Guitar, "Synth Lead": Piano, Keys: Piano, Guitar, "Vox Chop": Mic };

function Clip({ track, region, dim }: { track: Track; region: Region; dim: boolean }) {
  const { snap, move, commit } = useStudio();
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, x = e.clientX, start = region.start, width = el.parentElement!.clientWidth;
    let last = start;
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (ev) => {
      const next = Math.max(0, Math.min(BEATS - region.length, Math.round((start + ((ev.clientX - x) / width) * BEATS) / snap) * snap));
      if (next === last) return;
      if (last === start) commit();
      last = next; move(track.id, region.id, next);
    };
    el.onlostpointercapture = () => { el.onpointermove = null; };
  };
  const wave = track.kind === "Audio" || track.kind === "Loop";
  const n = Math.max(4, Math.round(region.length * (wave ? 2 : 0.16)));
  return (
    <div onPointerDown={down} className="absolute inset-y-1 cursor-grab touch-none overflow-hidden rounded-lg border" style={{ left: `${(region.start / BEATS) * 100}%`, width: `${(region.length / BEATS) * 100}%`, borderColor: track.color, background: track.color + "40", opacity: dim ? 0.35 : 1 }}>
      <svg className="h-full w-full" viewBox={`0 0 ${n * 10} 60`} preserveAspectRatio="none" fill={track.color}>
        {Array.from({ length: n }, (_, i) => {
          const h = 6 + Math.abs(Math.sin(i * 0.8) * Math.sin(i * 2.3)) * 46;
          return wave ? <rect key={i} x={i * 10} width={6} y={30 - h / 2} height={h} /> : <rect key={i} x={i * 10} width={9.5} rx={0.5} y={8 + ((i * 7) % 5) * 9} height={7} />;
        })}
      </svg>
    </div>
  );
}

export default function Timeline({ onSeek }: { onSeek: (beat: number) => void }) {
  const { tracks, patch, removeTrack, position } = useStudio();
  return (
    <div className="min-h-0 flex-1 overflow-auto p-1">
      <div className="relative min-w-[760px]">
        <div className="sticky top-0 z-20 ml-56 h-7 cursor-pointer bg-[#140f26]" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek(((e.clientX - r.left) / r.width) * BEATS); }}>
          {Array.from({ length: BEATS / 16 }, (_, i) => <span key={i} className="absolute top-1 text-xs" style={{ left: `${(i * 100) / (BEATS / 16)}%` }}>{i * 4 + 1}</span>)}
        </div>
        {tracks.map((t) => {
          const Icon = icons[t.name] ?? (t.kind === "Audio" ? Mic : Music);
          return (
            <div key={t.id} className="mb-1 flex h-[84px]">
              <div className="flex w-56 shrink-0 gap-3 rounded-l-lg border-l-4 px-2 py-1" style={{ borderColor: t.color, background: t.color + "1f" }}>
                <Icon className="mt-3 shrink-0" style={{ color: t.color }} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between"><b className="truncate">{t.name}</b><button aria-label={`Delete ${t.name}`} onClick={() => removeTrack(t.id)} className="text-slate-400 hover:text-red-400">✕</button></div>
                  <div className="my-1 flex gap-2 text-xs">{(["mute", "solo"] as const).map((k) => <button key={k} aria-pressed={t[k]} aria-label={`${k} ${t.name}`} onClick={() => patch(t.id, { [k]: !t[k] })} className={`chip !py-0.5 capitalize ${t[k] ? "!bg-purple" : ""}`}>{k}</button>)}</div>
                  <div className="flex items-center gap-2 text-xs"><span className="w-14">{db(t.volume)} dB</span><input type="range" min={0} max={1} step={0.01} value={t.volume} aria-label={`${t.name} volume`} onChange={(e) => patch(t.id, { volume: +e.target.value })} className="w-full min-w-0" style={{ accentColor: t.color }} /></div>
                </div>
              </div>
              <div className="relative flex-1" style={{ backgroundImage: "linear-gradient(90deg,#3b2a6366 1px,transparent 1px)", backgroundSize: `${100 / 16}% 100%` }}>
                {t.regions.map((r) => <Clip key={r.id} track={t} region={r} dim={!audible(t, tracks)} />)}
              </div>
            </div>
          );
        })}
        <div className="pointer-events-none absolute inset-y-0 left-56 right-0"><div className="absolute inset-y-0 w-0.5 bg-purple shadow-[0_0_8px_#a855f7]" style={{ left: `${(position / BEATS) * 100}%` }} /></div>
      </div>
    </div>
  );
}
