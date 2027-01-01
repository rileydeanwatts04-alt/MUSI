"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Cover } from "@/components/sig/SongCard";
import { Official } from "@/components/Badges";
import { asTrack } from "@/lib/player";
import { songName, type Song } from "@/lib/explore";
export const More = ({ href, children = "See more" }: { href: string; children?: string }) => <Link href={href} className="flex shrink-0 items-center gap-1.5 font-semibold text-purple hover:underline">{children}<ArrowRight size={17} /></Link>;
export const Head = ({ title, href, more }: { title: string; href?: string; more?: string }) => <div className="flex items-center justify-between gap-3"><h2 className="text-xl">{title}</h2>{href && <More href={href}>{more}</More>}</div>;
export const Tick = Official;
// Songs side by side. Swipe along.
export default function Shelf({ songs, title, href = "/discover?tab=charts" }: { songs: Song[]; title: string; href?: string }) {
  const list = songs.map(asTrack); if (!songs.length) return null;
  return <section className="min-w-0 space-y-3"><Head title={title} href={href} /><ul className="snap">{songs.map((s, i) => <li key={s.id} className="w-[7.5rem] sm:w-44"><Cover t={list[i]} list={list} at={i} className="aspect-square w-full rounded-2xl" /><b className="mt-2 line-clamp-2 break-words font-semibold leading-snug">{songName(s)}</b>{s.by && <Link href={`/user?id=${s.by.id}`} className="block truncate text-sm text-slate-400 hover:underline">{s.by.name}</Link>}</li>)}</ul></section>;
}
