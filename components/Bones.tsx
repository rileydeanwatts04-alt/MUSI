import Stave from "@/components/sig/Stave";
// While something loads, a few notes hop along a line of music. Once it's loaded this is just the message, if there is one.
export default function Bones({ note, rows = 3, className = "text-slate-300" }: { note: string; rows?: number; tall?: boolean; className?: string }) {
  if (note !== "Loading…") return <p role="status" aria-live="polite" className={`${className} empty:hidden`}>{note}</p>;
  return <div role="status" aria-label="Loading" className={`grid place-items-center ${rows > 1 ? "min-h-64" : "min-h-32"}`}><Stave /></div>;
}
