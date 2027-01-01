// Grey shapes while something loads, so a page is never blank. Once it's loaded this is just the message, if there is one.
export default function Bones({ note, rows = 3, tall, className = "text-slate-300" }: { note: string; rows?: number; tall?: boolean; className?: string }) {
  if (note !== "Loading…") return <p role="status" aria-live="polite" className={`${className} empty:hidden`}>{note}</p>;
  return <div role="status" aria-label="Loading" className="space-y-3">{Array.from({ length: rows }, (_, i) => <div key={i} className="glass space-y-4 p-4"><div className="flex items-center gap-3"><span className="bone h-11 w-11 !rounded-full" /><span className="flex-1 space-y-2"><span className="bone block h-3.5 w-1/3" /><span className="bone block h-3 w-1/5" /></span></div>{tall && <span className="bone block h-40 w-full !rounded-2xl" />}<span className="bone block h-3.5 w-3/4" /></div>)}</div>;
}
