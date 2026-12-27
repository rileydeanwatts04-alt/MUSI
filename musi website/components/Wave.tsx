export default function Wave({ color, seed = 1, className = "h-8" }: { color: string; seed?: number; className?: string }) {
  return <div aria-hidden className={`flex items-center gap-[2px] overflow-hidden ${className}`}>{Array.from({ length: 90 }, (_, i) =>
    <span key={i} className="w-[2px] shrink-0 rounded-full" style={{ background: color, height: `${8 + Math.abs(Math.sin(i * 0.23 * seed) * Math.sin(i * 1.7)) * 92}%` }} />)}</div>;
}
