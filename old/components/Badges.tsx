"use client";
import { label } from "@/lib/badges";
import { useStudio } from "@/lib/store";

// Shows badge icons. Pass `list` for badges from the database; otherwise it
// falls back to badges saved on this device.
export default function Badges({ list, who = "me", size }: { list?: string[]; who?: string; size: string }) {
  const local = useStudio((s) => s.badges[who]);
  const badges = list ?? local ?? [];
  if (!badges.length) return null;
  return <span className="inline-flex flex-wrap items-center gap-1">{badges.map((b) => <img key={b} src={`/badges/${b}.png`} alt={label(b)} title={label(b)} className={`${size} object-contain`} />)}</span>;
}
