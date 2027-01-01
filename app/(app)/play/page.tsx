"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AudioWaveform, Clapperboard, Flame, Link2, Lock, MapPin, Swords } from "lucide-react";
import Battles from "@/components/play/Battles";
import Chain from "@/components/play/Chain";
import { Busk, Capsule, FindSound, Tok } from "@/components/play/More";
import Riff from "@/components/play/Riff";
const ROOMS = [["riff", Flame, "Daily Riff", "One idea a day. 60 seconds to answer it.", "from-[#f59e0b] to-[#db2777]"], ["chain", Link2, "Song Chain", "Add 10 seconds to a stranger’s song.", "from-[#0f766e] to-[#1d4ed8]"], ["battles", Swords, "Battles", "Your song against theirs. Fans decide.", "from-[#dc2626] to-[#7e22ce]"], ["busk", MapPin, "Busk Mode", "See who’s playing in the street right now.", "from-[#be185d] to-[#6d28d9]"], ["sound", AudioWaveform, "Find My Sound", "Sing, and meet voices that fit yours.", "from-[#0e7490] to-[#6d28d9]"], ["capsule", Lock, "Time Capsule", "Leave a song for future you.", "from-[#b45309] to-[#7e22ce]"], ["tiktok", Clapperboard, "Make a TikTok", "Turn your song into a video.", "from-[#0891b2] to-[#db2777]"]] as const;
function Room() {
  const q = useSearchParams(), router = useRouter(), chain = q.get("chain"), tab = chain ? "chain" : q.get("tab"), room = ROOMS.find((r) => r[0] === tab), go = (t: string) => router.push(t ? `/play?tab=${t}` : "/play");
  return <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">{room ? <><div className="flex flex-wrap items-center gap-3"><button className="chip !px-5" onClick={() => go("")}>Back to Play</button><h1 className="text-3xl font-extrabold">{room[2]}</h1></div>{tab === "riff" ? <Riff /> : tab === "chain" ? <Chain open={chain} /> : tab === "battles" ? <Battles /> : tab === "busk" ? <Busk /> : tab === "sound" ? <FindSound /> : tab === "capsule" ? <Capsule /> : <Tok />}</> : <><h1 className="text-4xl font-extrabold sm:text-5xl">Play</h1><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{ROOMS.map(([k, I, n, d, c], i) => <button key={k} onClick={() => go(k)} className={`flex min-h-[170px] flex-col rounded-[24px] bg-gradient-to-br p-6 text-left transition hover:-translate-y-1 ${c} ${i ? "" : "sm:col-span-2"}`}><I size={i ? 34 : 46} strokeWidth={2.2} /><b className={`mt-auto pt-4 ${i ? "text-2xl" : "text-4xl"}`}>{n}</b><span className="text-lg text-white/90">{d}</span></button>)}</div></>}</main>;
}
export default function Page() { return <Suspense><Room /></Suspense>; }
