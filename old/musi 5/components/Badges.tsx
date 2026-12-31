"use client";
import { label } from "@/lib/badges";
import { useStudio } from "@/lib/store";

export default function Badges({ who, size }: { who: string; size: string }) {
  const list = useStudio((s) => s.badges[who]);
  if (!list?.length) return null;
  return <span className="inline-flex flex-wrap items-center gap-1">{list.map((b) => <img key={b} src={`/badges/${b}.png`} alt={label(b)} title={label(b)} className={`${size} object-contain`} />)}</span>;
}
