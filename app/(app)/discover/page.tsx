"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, CalendarSearch, Clapperboard, Handshake, Landmark, MapPinned, MoonStar, PartyPopper, Route,
  ArrowLeft, BadgeCheck, BarChart3, BookHeart, BookOpen, EyeOff, Hand, History as HistoryIcon, ListMusic, Mail, MessageSquareHeart, Orbit, Radar as RadarIcon, Radio, ScanSearch, Shirt, Star, StickyNote, Target, Trophy, UsersRound } from "lucide-react";
import Blind from "@/components/discover/Blind";
import Playlists from "@/components/discover/Playlists";
import { Charts, Radar, Scout, Story } from "@/components/discover/Radar";
import RadioRoom from "@/components/discover/RadioRoom";
import Spotlight from "@/components/discover/Spotlight";
import Twins from "@/components/discover/Twins";
import Universe from "@/components/discover/Universe";
import Wall from "@/components/discover/Wall";
import Clubs from "@/components/fans/Clubs";
import Drops from "@/components/fans/Drops";
import History from "@/components/fans/History";
import Letters from "@/components/fans/Letters";
import Memories from "@/components/fans/Memories";
import Milestones from "@/components/fans/Milestones";
import Missions from "@/components/fans/Missions";
import Requests from "@/components/fans/Requests";
import Aftershow from "@/components/shows/Aftershow";
import Buddy from "@/components/shows/Buddy";
import Cities, { Scene } from "@/components/shows/Cities";
import Festivals from "@/components/shows/Festivals";
import LinkUp from "@/components/shows/LinkUp";
import Premiere from "@/components/shows/Premiere";
import Tonight from "@/components/shows/Tonight";
import Tours from "@/components/shows/Tours";
import Venues from "@/components/shows/Venues";
const OUT = [["tonight", "Tonight", "What’s on near you", MoonStar, "#4338ca", Tonight], ["cities", "Cities", "A music homepage for every place", Building2, "#7c3aed", Cities], ["tours", "Tour Tracker", "Dates from artists you follow", Route, "#0f766e", Tours], ["buddy", "Gig Buddy", "Find someone to go with", Handshake, "#15803d", Buddy], ["festivals", "Festival Finder", "By place, genre and date", CalendarSearch, "#b45309", Festivals], ["venues", "Venue Stories", "The places and their history", Landmark, "#9d174d", Venues], ["scene", "Local Scene", "Musicians and venues in one town", MapPinned, "#1d4ed8", Scene], ["aftershow", "Aftershow", "Talk about last night", PartyPopper, "#be185d", Aftershow]] as const;
const MAKE = [["premiere", "Premiere Night", "New songs, launched together", Clapperboard, "#6d28d9", Premiere], ["linkup", "LinkUp", "Find a drummer, producer or photographer", UsersRound, "#c2410c", LinkUp]] as const;
const FANS = [["clubs", "Fan Clubs", "Official clubs with members-only updates", BadgeCheck, "#7c3aed", Clubs], ["missions", "Fan Missions", "Fun things to do for artists", Target, "#15803d", Missions], ["memories", "Memories", "Your own music timeline", BookHeart, "#be185d", Memories], ["requests", "Requests", "Ask for songs, covers and more", Hand, "#1d4ed8", Requests], ["history", "Listening History", "Everything you’ve played", HistoryIcon, "#0f766e", History], ["letters", "Fan Letters", "Say what their music means", Mail, "#b45309", Letters], ["drops", "Merch Drops", "Limited merch from artists", Shirt, "#9d174d", Drops], ["milestones", "Fan Milestones", "Cheer the big moments", Trophy, "#a16207", Milestones]] as const;
const ROOMS = [["radar", "Radar", "Artists on the rise this week", RadarIcon, "#7c3aed", Radar], ["charts", "Charts", "Top songs and emerging artists", BarChart3, "#b45309", Charts], ["radio", "Radio", "Non-stop music, members first", Radio, "#be185d", RadioRoom], ["mystery", "Blind Discovery", "Hear it first, then see who made it", EyeOff, "#1d4ed8", () => <RadioRoom key="blind" blind />], ["story", "One Song, One Story", "A song a day and what’s behind it", BookOpen, "#0f766e", Story], ["universe", "Universe", "A star map of everyone on Musi", Orbit, "#4338ca", Universe], ["scout", "Scout", "Find artists by sound and town", ScanSearch, "#15803d", Scout], ["match", "Match", "People who love the same music", UsersRound, "#9d174d", Twins], ["playlists", "Playlists", "Built by the community", ListMusic, "#6d28d9", Playlists], ["wall", "The Wall", "One note a day each", StickyNote, "#c2410c", Wall], ["spotlight", "Spotlight", "Picked by the Musi team", Star, "#a16207", Spotlight], ["feedback", "Blind Feedback", "Honest notes on your track", MessageSquareHeart, "#0e7490", Blind]] as const;
function Discover() {
  const q = useSearchParams().get("tab") ?? "", router = useRouter(), room = [...ROOMS, ...FANS, ...OUT, ...MAKE].find((r) => r[0] === q);
  if (room) { const [, name, , Icon, , Room] = room; return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6"><button className="flex items-center gap-2 text-slate-300 hover:text-white" onClick={() => router.push("/discover")}><ArrowLeft size={18} />Discover</button><h1 className="flex items-center gap-3 text-3xl font-extrabold"><Icon className="text-purple" />{name}</h1><Room /></main>; }
  const tiles = (list: typeof ROOMS | typeof FANS | typeof OUT | typeof MAKE) => <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{list.map(([id, name, about, Icon, c]) => <button key={id} onClick={() => router.push(`/discover?tab=${id}`)} className="flex min-h-36 flex-col items-start justify-between gap-4 rounded-[24px] p-5 text-left text-white" style={{ background: `linear-gradient(145deg, ${c}, #150f22)` }}><Icon size={30} aria-hidden /><span><b className="block text-lg font-extrabold sm:text-xl">{name}</b><span className="text-white/85">{about}</span></span></button>)}</div>;
  return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6"><h1 className="text-3xl font-extrabold">Discover</h1><button onClick={() => router.push("/vision")} className="vision relative block w-full overflow-hidden rounded-[28px] p-7 text-left text-white"><span aria-hidden className="beams"><i /><i /><i /><i /></span><span className="relative block"><b className="block text-4xl font-extrabold">musiVISION</b><span className="text-lg">One world. One stage. One winner.</span></span></button><h2 className="text-xl font-bold">Live music</h2>{tiles(OUT)}<h2 className="pt-3 text-xl font-bold">Make it together</h2>{tiles(MAKE)}<h2 className="pt-3 text-xl font-bold">For fans</h2>{tiles(FANS)}<h2 className="pt-3 text-xl font-bold">Find music</h2>{tiles(ROOMS)}</main>;
}
export default function Page() { return <Suspense><Discover /></Suspense>; }
