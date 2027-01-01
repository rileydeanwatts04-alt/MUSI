import Link from "next/link";
export type GigLite = { id: string; title: string; town: string; venue: string; starts_at: string; poster?: string; price?: string };
export const DateBox = ({ at }: { at: string }) => { const d = new Date(at); return <span className="grid w-14 shrink-0 place-items-center rounded-xl bg-[#07050c] py-2 text-center ring-1 ring-white/10"><span className="text-xs font-bold text-purple">{d.toLocaleDateString("en-GB", { month: "short" })}</span><b className="text-xl leading-none">{d.getDate()}</b></span>; };
export const price = (p = "") => (!p ? "" : /^(free|0)$/i.test(p.trim()) ? "Free" : `From ${/^\d+(\.\d{1,2})?$/.test(p.trim()) ? `£${Number(p).toFixed(2)}` : p}`);
// A gig with its poster. Opens it on the Gigs page.
export default function GigCard({ g, small }: { g: GigLite; small?: boolean }) {
  return <Link href={`/gigs?id=${g.id}`} className="glass block overflow-hidden hover:border-purple"><span className={`block bg-cover bg-center ${small ? "h-24" : "h-36"}`} style={{ backgroundImage: `linear-gradient(#0000 40%,#120b1f),url("${g.poster || "/art/stage.jpg"}")` }} /><span className="flex items-center gap-3 p-3"><DateBox at={g.starts_at} /><span className="min-w-0"><b className="block truncate">{g.title}</b><span className="block truncate text-sm text-slate-400">{g.venue}, {g.town}</span>{g.price && <span className="block text-sm text-amber-300">{price(g.price)}</span>}</span></span></Link>;
}
