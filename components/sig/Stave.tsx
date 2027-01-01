// What Musi looks like while it's busy: three notes taking turns to hop along five lines.
export default function Stave({ className = "h-12 w-28" }: { className?: string }) {
  return <svg viewBox="0 0 112 48" aria-hidden className={`stave ${className}`} fill="none">{[8, 16, 24, 32, 40].map((y) => <path key={y} d={`M2 ${y}H110`} stroke="currentColor" opacity=".28" strokeWidth="1.2" />)}{[[24, 32], [56, 20], [88, 28]].map(([x, y], i) => <g key={x} className="stave-note" style={{ animationDelay: `${i * 0.16}s` }} fill="rgb(var(--accent))"><path d={`M${x + 5.2} ${y}V${y - 19}`} stroke="rgb(var(--accent))" strokeWidth="2" strokeLinecap="round" /><ellipse cx={x} cy={y} rx="6.2" ry="4.4" transform={`rotate(-22 ${x} ${y})`} /></g>)}</svg>;
}
