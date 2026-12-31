"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BarChart3, BookOpen, EyeOff, ListMusic, MessageSquareHeart, Orbit, Radar as RadarIcon, Radio, ScanSearch, Star, StickyNote, UsersRound } from "lucide-react";
import Blind from "@/components/discover/Blind";
import Playlists from "@/components/discover/Playlists";
import { Charts, Radar, Scout, Story } from "@/components/discover/Radar";
import RadioRoom from "@/components/discover/RadioRoom";
import Spotlight from "@/components/discover/Spotlight";
import Twins from "@/components/discover/Twins";
import Universe from "@/components/discover/Universe";
import Wall from "@/components/discover/Wall";
const ROOMS = [["radar", "Radar", "Artists on the rise this week", RadarIcon, "#7c3aed", Radar], ["charts", "Charts", "Top songs and emerging artists", BarChart3, "#b45309", Charts], ["radio", "Radio", "Non-stop songs by members", Radio, "#be185d", RadioRoom], ["mystery", "Blind Discovery", "Hear it first, then see who made it", EyeOff, "#1d4ed8", () => <RadioRoom key="blind" blind />], ["story", "One Song, One Story", "A song a day and what’s behind it", BookOpen, "#0f766e", Story], ["universe", "Universe", "A star map of everyone on Musi", Orbit, "#4338ca", Universe], ["scout", "Scout", "Find artists by sound and town", ScanSearch, "#15803d", Scout], ["match", "Match", "People who love the same music", UsersRound, "#9d174d", Twins], ["playlists", "Playlists", "Built by the community", ListMusic, "#6d28d9", Playlists], ["wall", "The Wall", "One note a day each", StickyNote, "#c2410c", Wall], ["spotlight", "Spotlight", "Picked by the Musi team", Star, "#a16207", Spotlight], ["feedback", "Blind Feedback", "Honest notes on your track", MessageSquareHeart, "#0e7490", Blind]] as const;
function Discover() {
  const q = useSearchParams().get("tab") ?? "", router = useRouter(), room = ROOMS.find((r) => r[0] === q);
  if (room) { const [, name, , Icon, , Room] = room; return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6"><button className="flex items-center gap-2 text-slate-300 hover:text-white" onClick={() => router.push("/discover")}><ArrowLeft size={18} />Discover</button><h1 className="flex items-center gap-3 text-3xl font-extrabold"><Icon className="text-purple" />{name}</h1><Room /></main>; }
  return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6"><h1 className="text-3xl font-extrabold">Discover</h1><div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">{ROOMS.map(([id, name, about, Icon, c]) => <button key={id} onClick={() => router.push(`/discover?tab=${id}`)} className="flex min-h-36 flex-col items-start justify-between gap-4 rounded-[24px] p-5 text-left text-white" style={{ background: `linear-gradient(145deg, ${c}, #150f22)` }}><Icon size={30} aria-hidden /><span><b className="block text-lg font-extrabold sm:text-xl">{name}</b><span className="text-white/85">{about}</span></span></button>)}</div></main>;
}
export default function Page() { return <Suspense><Discover /></Suspense>; }
