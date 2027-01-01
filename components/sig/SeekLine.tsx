"use client";
import { clock } from "@/lib/player";
export default function Seek({ time, length, onSeek }: { time: number; length: number; onSeek: (s: number) => void }) {
  return <input type="range" aria-label="Where you are in the song" aria-valuetext={`${clock(time)} of ${clock(length)}`} min={0} max={length || 1} step={0.1} value={Math.min(time, length || 1)} disabled={!length} onChange={(e) => onSeek(Number(e.target.value))} className="seek-line block" style={{ "--at": `${length ? (time / length) * 100 : 0}%` } as React.CSSProperties} />;
}
