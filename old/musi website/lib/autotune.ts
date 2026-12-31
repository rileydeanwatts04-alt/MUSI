// Offline pitch correction: detect pitch by autocorrelation, snap to a scale, re-space pitch periods.
export const KEYS = ["Chromatic", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export type Tune = { key: string; strength: number };
function snap(f: number, key: string) {
  const midi = 69 + 12 * Math.log2(f / 440), root = KEYS.indexOf(key) - 1;
  let best = Math.round(midi);
  if (root >= 0) {
    let d = 99;
    for (let n = Math.floor(midi) - 2; n <= midi + 2; n++)
      if ([0, 2, 4, 5, 7, 9, 11].includes((((n - root) % 12) + 12) % 12) && Math.abs(n - midi) < d) { d = Math.abs(n - midi); best = n; }
  }
  return 440 * 2 ** ((best - 69) / 12);
}
function period(x: Float32Array, at: number, rate: number) {
  const size = 1024, min = Math.floor(rate / 800), max = Math.ceil(rate / 80);
  if (at + size + max >= x.length) return 0;
  const score = new Float32Array(max + 1);
  let top = 0;
  for (let lag = min; lag <= max; lag++) {
    let c = 0, a = 0, b = 0;
    for (let i = 0; i < size; i += 2) { const p = x[at + i], q = x[at + i + lag]; c += p * q; a += p * p; b += q * q; }
    score[lag] = a > 0.01 ? c / Math.sqrt(a * b || 1) : 0;
    top = Math.max(top, score[lag]);
  }
  if (top < 0.7) return 0;
  for (let lag = min + 1; lag < max; lag++) if (score[lag] > top * 0.93 && score[lag] >= score[lag + 1]) return lag;
  return 0;
}
export function autotune(x: Float32Array, rate: number, { key, strength }: Tune) {
  const hop = 512, periods: number[] = [];
  for (let at = 0; at < x.length; at += hop) periods.push(period(x, at, rate));
  const at = (i: number) => periods[Math.min(periods.length - 1, Math.floor(i / hop))];
  const marks: number[] = [];
  for (let i = 0; i < x.length; i += at(i) || 256) marks.push(i);
  const out = new Float32Array(x.length), weight = new Float32Array(x.length);
  let m = 0;
  for (let t = 0; t < x.length; ) {
    while (m < marks.length - 1 && Math.abs(marks[m + 1] - t) <= Math.abs(marks[m] - t)) m++;
    const p = at(t), size = p || 256;
    const ratio = p ? (snap(rate / p, key) / (rate / p)) ** strength : 1;
    for (let i = -size; i < size; i++) {
      const from = marks[m] + i, to = Math.round(t) + i;
      if (from < 0 || to < 0 || from >= x.length || to >= x.length) continue;
      const w = 0.5 + 0.5 * Math.cos((Math.PI * i) / size);
      out[to] += x[from] * w; weight[to] += w;
    }
    t += size / ratio;
  }
  for (let i = 0; i < out.length; i++) if (weight[i] > 0.001) out[i] /= weight[i];
  return out;
}
