"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { TrendingUp } from "lucide-react";
import Avatar from "./Avatar";
import Tray from "./stories/Tray";
import Badges from "./Badges";
import LiveFeed, { KINDS } from "./LiveFeed";
import { db } from "@/lib/supabase";

const box = "rounded-[24px] border border-white/[.07] bg-[#15111e] p-4";
export default function CommunityLive({ tag, post, clear }: { post: string; tag: string; clear: () => void }) {
  const [members, setMembers] = useState<{ id: string; name: string; role: string; official: boolean; plus: string; avatar: string; tags: string[]; badges: string[] }[]>([]), [tags, setTags] = useState<[string, number][]>([]);
  const [view, setView] = useState("For you"), [kind, setKind] = useState("");
  const [picked, setPicked] = useState("");
  useEffect(() => {
    db!.from("profiles").select("id,name,role,official,avatar,tags,badges,plus").order("created_at", { ascending: false }).limit(12).then(({ data }) => setMembers(data ?? []));
    db!.from("posts").select("body").eq("removed", false).order("created_at", { ascending: false }).limit(200).then(({ data }) => {
      const count: Record<string, number> = {};
      data?.forEach((p) => new Set(p.body.toLowerCase().match(/#[\p{L}\p{N}_]+/gu) ?? []).forEach((t) => (count[t as string] = (count[t as string] ?? 0) + 1)));
      setTags(Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 5));
    });
  }, []);
  const active = picked || tag;
  if (post) return <main className="mx-auto max-w-2xl space-y-4 p-5"><Link href="/community" className="chip w-fit">Back to Community</Link><LiveFeed key={post} pins={[post]} one compose={false} /></main>;
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-5 lg:flex-row">
      <section className="min-w-0 flex-1 space-y-4">
        {view !== "Swipe" && <Tray />}
        {view !== "Swipe" && <div className="flex gap-5 overflow-x-auto pb-1 text-center text-xs">
          {members.map((m) => (
            <Link key={m.id} href={`/user?id=${m.id}`} className="shrink-0">
              <div className="mx-auto w-fit rounded-full p-1"><Avatar src={m.avatar || undefined} name={m.name} className="h-16 w-16 text-xl" /></div>
              <p className="mt-1 w-20 truncate">{m.name}</p>
              {!!m.tags?.length && <p className="w-20 truncate text-[10px] text-teal">{m.tags.join(" · ")}</p>}
            </Link>
          ))}
        </div>}
        <div className="flex gap-2 overflow-x-auto">{["For you", "Following", "Videos", "Swipe", "Saved"].map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`shrink-0 rounded-full px-5 py-2 font-semibold ${view === v ? "bg-purple text-white" : "bg-line"}`}>{v}</button>)}</div>
        <div className="flex gap-2 overflow-x-auto text-xs">{[["", "Everything"], ...KINDS.slice(1)].map(([k, l]) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={`shrink-0 rounded-full border px-3 py-1 ${kind === k ? "border-purple text-purple" : "border-line text-slate-400"}`}>{l}</button>)}</div>
        {active && <p className="text-lg">{active.startsWith("#") ? active : `#${active}`} <button className="chip inline-flex" onClick={() => { setPicked(""); clear(); }}>Show all</button></p>}
        <LiveFeed key={view} forYou={view === "For you"} tag={active.replace("#", "")} kind={kind} following={view === "Following"} videos={view === "Videos"} swipe={view === "Swipe"} savedOnly={view === "Saved"} />
      </section>
      <aside className="space-y-4 lg:sticky lg:top-4 lg:w-80 lg:self-start">
        <div className={box}><h2 className="mb-3 text-lg font-semibold">New on Musi</h2>{members.slice(0, 4).map((m) => <Link key={m.id} href={`/user?id=${m.id}`} className="mb-3 flex items-center gap-3"><Avatar src={m.avatar || undefined} name={m.name} /><div className="min-w-0"><p className="flex items-center gap-1 truncate">{m.name}<Badges list={m.badges} role={m.role} max={1} official={m.official} plus={m.plus} /></p><p className="truncate text-xs text-slate-400">{m.tags?.length ? m.tags.join(" · ") : m.role[0].toUpperCase() + m.role.slice(1)}</p></div></Link>)}</div>
        <div className={box}><h2 className="mb-3 text-lg font-semibold">Trending on Musi</h2>{tags.map(([t, n]) => <button key={t} onClick={() => setPicked(t)} className="mb-3 flex w-full items-center gap-4 text-left"><TrendingUp className="text-purple" /><span>{t}<small className="block text-slate-400">{n} {n === 1 ? "post" : "posts"}</small></span></button>)}{!tags.length && <p className="text-slate-400">Add a #hashtag to a post to start a trend.</p>}</div>
        <Link href="/support" className="block text-center text-xs text-slate-400 underline">Help and support</Link>
      </aside>
    </main>
  );
}
