"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Battles from "@/components/play/Battles";
import Chain from "@/components/play/Chain";
import { Busk, Capsule, FindSound, Tok } from "@/components/play/More";
import Riff from "@/components/play/Riff";
const ROOMS = [["riff", "Daily Riff", "One idea a day. 60 seconds to answer it."], ["chain", "Song Chain", "Add 10 seconds to a stranger’s song."], ["battles", "Battles", "Your song against theirs. Fans decide."], ["busk", "Busk Mode", "See who’s playing in the street right now."], ["sound", "Find My Sound", "Sing, and meet voices that fit yours."], ["capsule", "Time Capsule", "Leave a song for future you."], ["tiktok", "Make a TikTok", "Turn your song into a video."]] as const;
function Room() {
  const q = useSearchParams(), router = useRouter(), chain = q.get("chain"), tab = chain ? "chain" : q.get("tab"), room = ROOMS.find((r) => r[0] === tab), go = (t: string) => router.push(t ? `/play?tab=${t}` : "/play");
  return <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">{room ? <><div className="flex flex-wrap items-center gap-3"><button className="chip !px-5" onClick={() => go("")}>Back to Play</button><h1 className="text-3xl font-extrabold">{room[1]}</h1></div>{tab === "riff" ? <Riff /> : tab === "chain" ? <Chain open={chain} /> : tab === "battles" ? <Battles /> : tab === "busk" ? <Busk /> : tab === "sound" ? <FindSound /> : tab === "capsule" ? <Capsule /> : <Tok />}</> : <><h1>Play</h1><button onClick={() => go("riff")} className="press glow flex min-h-44 w-full flex-col justify-end rounded-3xl bg-gradient-to-br from-[#7a2bff] to-[#2a0a66] p-6 text-left sm:p-8"><span className="block text-3xl font-bold">{ROOMS[0][1]}</span><span className="mt-1 text-lg">{ROOMS[0][2]}</span></button><div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{ROOMS.slice(1).map(([k, n, d]) => <button key={k} onClick={() => go(k)} className="glass press p-4 text-left hover:!border-purple"><span className="block text-lg font-bold leading-tight">{n}</span><span className="mt-1 block text-sm leading-snug text-slate-400">{d}</span></button>)}</div></>}</main>;
}
export default function Page() { return <Suspense><Room /></Suspense>; }
