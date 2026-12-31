"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { Badge } from "@/components/Badges";
import { call } from "@/lib/explore";
// On Home: today's riff, and a welcome for new founding members.
export default function Today() {
  const [d, setD] = useState<{ idea: string; done: boolean; streak: number } | null>(null), [no, setNo] = useState(0);
  useEffect(() => { call<typeof d>("riff_today").then(({ data }) => setD(data)); const f = (e: Event) => setNo((e as CustomEvent<number>).detail); addEventListener("musi-founding", f); return () => removeEventListener("musi-founding", f); }, []);
  return <>{!!no && <Link href="/invite" className="flex items-center gap-4 rounded-[28px] bg-gradient-to-r from-amber-200 to-amber-500 p-5 text-[#2b1500]"><Badge id="founding-member" size={56} /><span className="min-w-0"><b className="block text-2xl">You’re Founding Member #{no}</b>Only the first 1,000 people get one. It’s on your profile now.</span></Link>}
    {d && <Link href="/play?tab=riff" className="flex flex-wrap items-center gap-4 rounded-[28px] bg-gradient-to-r from-[#f59e0b] via-[#db2777] to-[#7c3aed] p-5"><Flame size={38} /><span className="mr-auto min-w-0 flex-1 basis-52"><b className="block text-xl">{d.idea}</b><span className="text-white/90">Today’s Daily Riff{d.streak > 1 && `. You’re on ${d.streak} days in a row`}</span></span><span className="rounded-full bg-white px-5 py-2 font-semibold text-[#4c1d95]">{d.done ? "Vote" : "Have a go"}</span></Link>}</>;
}
