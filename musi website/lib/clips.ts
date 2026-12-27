import { create } from "zustand";
import { useStudio, BEATS, type Region, type Track } from "./store";
const uid = () => crypto.randomUUID();
export const useSelection = create<{ id: string; clip: Region | null }>(() => ({ id: "", clip: null }));
const find = () => {
  const id = useSelection.getState().id;
  for (const t of useStudio.getState().tracks) { const r = t.regions.find((x) => x.id === id); if (r) return { t, r }; }
};
function change(tracks: Track[]) { useStudio.getState().commit(); useStudio.setState({ tracks }); }
const regions = (trackId: string, list: (r: Region[]) => Region[]) =>
  change(useStudio.getState().tracks.map((t) => (t.id === trackId ? { ...t, regions: list(t.regions) } : t)));
export function update(p: Partial<Region>) { const f = find(); if (f) regions(f.t.id, (l) => l.map((r) => (r.id === f.r.id ? { ...r, ...p } : r))); }
// Moves or resizes a clip, possibly onto another track.
export function place(fromId: string, toId: string, next: Region) {
  change(useStudio.getState().tracks.map((t) => {
    const kept = t.regions.filter((r) => r.id !== next.id);
    if (t.id !== toId) return t.id === fromId ? { ...t, regions: kept } : t;
    return { ...t, regions: t.id === fromId ? t.regions.map((r) => (r.id === next.id ? next : r)) : [...kept, next] };
  }));
}
export function split() {
  const f = find(), at = useStudio.getState().position;
  if (!f || at <= f.r.start || at >= f.r.start + f.r.length) return;
  const { t, r } = f, d = at - r.start;
  regions(t.id, (l) => l.flatMap((x) => x.id !== r.id ? [x] : [
    { ...r, length: d, fadeOut: 0 }, { ...r, id: uid(), start: at, length: r.length - d, offset: (r.offset ?? 0) + d, fadeIn: 0 }]));
}
export function repeat(times: number) {
  const f = find(); if (!f) return;
  const copies = Array.from({ length: times }, (_, i) => ({ ...f.r, id: uid(), start: f.r.start + f.r.length * (i + 1) })).filter((c) => c.start + c.length <= BEATS);
  if (copies.length) regions(f.t.id, (l) => [...l, ...copies]);
}
export function remove() { const f = find(); if (f) regions(f.t.id, (l) => l.filter((r) => r.id !== f.r.id)); }
export function copy() { const f = find(); if (f) useSelection.setState({ clip: f.r }); }
export function paste() {
  const clip = useSelection.getState().clip, { tracks, position } = useStudio.getState(), target = find()?.t ?? tracks[0];
  if (!clip || !target) return;
  const next = { ...clip, id: uid(), start: Math.min(position, BEATS - clip.length) };
  regions(target.id, (l) => [...l, next]); useSelection.setState({ id: next.id });
}
// Joins the selected clip to the one that continues it.
export function join() {
  const f = find(); if (!f) return;
  const { t, r } = f;
  const n = t.regions.find((x) => x.id !== r.id && Math.abs(x.start - r.start - r.length) < 0.01 && x.buf === r.buf && (!r.buf || r.loop || Math.abs((x.offset ?? 0) - (r.offset ?? 0) - r.length) < 0.01));
  if (n) regions(t.id, (l) => l.filter((x) => x.id !== n.id).map((x) => (x.id === r.id ? { ...r, length: r.length + n.length, fadeOut: n.fadeOut } : x)));
}
export function duplicateTrack(id: string) {
  const { tracks } = useStudio.getState(), i = tracks.findIndex((t) => t.id === id), t = tracks[i];
  if (!t) return;
  const dup = { ...t, id: uid(), name: `${t.name} copy`, tune: undefined, regions: t.regions.map((r) => ({ ...r, id: uid(), buf: r.buf ?? (t.kind === "Audio" ? t.id : undefined) })) };
  change([...tracks.slice(0, i + 1), dup, ...tracks.slice(i + 1)]);
}
