"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/Badges";
import { call } from "@/lib/explore";
// On Home: today's riff, and a welcome for new founding members.
export default function Today() {
  const [d, setD] = useState<{ idea: string; done: boolean; streak: number } | null>(null), [no, setNo] = useState(0);
  useEffect(() => { call<typeof d>("riff_today").then(({ data }) => setD(data)); const f = (e: Event) => setNo((e as CustomEvent<number>).detail); addEventListener("musi-founding", f); return () => removeEventListener("musi-founding", f); }, []);
  return <>{!!no && <Link href="/invite" className="flex items-center gap-4 rounded-2xl bg-amber-300 p-5 text-[#2b1500]"><Badge id="founding-member" size={56} /><span className="min-w-0"><b className="block text-2xl">You’re Founding Member #{no}</b>Only the first 1,000 people get one. It’s on your profile now.</span></Link>}
    {d && <Link href="/play?tab=riff" className="flex flex-wrap items-end gap-4 rounded-2xl bg-[#130c20] p-5"><span className="mr-auto min-w-0 flex-1 basis-52"><span className="text-slate-400">Today’s riff{d.streak > 1 && `, day ${d.streak} of your streak`}</span><span className="disp mt-1 block text-2xl">{d.idea}</span></span><span className="rounded-lg bg-white px-5 py-2.5 font-bold text-[#241f2a]">{d.done ? "Vote" : "Have a go"}</span></Link>}</>;
}
