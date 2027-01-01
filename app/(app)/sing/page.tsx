"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Record from "@/components/sing/Record";
import { Room, RoomList } from "@/components/sing/Rooms";
import Songs from "@/components/sing/Songs";
import { Feed, Listen } from "@/components/sing/Takes";
import { Chips } from "@/components/fans/Bits";
import type { Take, Tune } from "@/lib/sing";
const TABS = [["songs", "Songs"], ["open", "Sing with someone"], ["rooms", "Sing rooms"], ["all", "Listen"], ["mine", "My singing"]] as const;
type Tab = (typeof TABS)[number][0];
function Sing() {
  const q = useSearchParams(), router = useRouter(), take = q.get("take"), room = q.get("room"), [tab, setTab] = useState<Tab>("songs"), [song, setSong] = useState<Tune | null>(null), [join, setJoin] = useState<Take | null>(null), home = () => router.push("/sing");
  if (join) return <Record song={join.song} join={join} onBack={() => setJoin(null)} onDone={(id) => { setJoin(null); router.push(`/sing?take=${id}`); }} />;
  if (room) return <Room key={room} id={room} onLeave={() => { setTab("rooms"); home(); }} />;
  if (take) return <Listen key={take} id={take} onJoin={setJoin} onBack={home} />;
  if (song) return <Record song={song} onBack={() => setSong(null)} onDone={(id) => { setSong(null); setTab("mine"); router.push(`/sing?take=${id}`); }} />;
  return <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6"><header className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#4c1d95] via-[#86198f] to-[#be185d] p-6 pr-36 sm:p-9 sm:pr-56"><h1 className="text-4xl font-extrabold sm:text-5xl">musi SING</h1><p className="mt-2 max-w-md text-lg">Karaoke with your friends. Sing on your own, find a duet partner, or open a room.</p><img src="/mascot/sing.svg" alt="" className="absolute -bottom-3 right-2 h-32 sm:right-10 sm:h-44" /></header>
    <Chips label="SING" list={TABS} value={tab} onPick={setTab} />{tab === "songs" ? <Songs go="Sing" onPick={setSong} /> : tab === "rooms" ? <RoomList onOpen={(id) => router.push(`/sing?room=${id}`)} /> : <Feed key={tab} what={tab} onOpen={(id) => router.push(`/sing?take=${id}`)} />}</main>;
}
export default function Page() { return <Suspense><Sing /></Suspense>; }
