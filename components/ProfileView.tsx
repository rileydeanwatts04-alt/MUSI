"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Avatar from "./Avatar";
import Badges, { Tag } from "./Badges";
import LiveFeed from "./LiveFeed";
import OnProfile from "./spotify/OnProfile";
import Roadmap from "./Roadmap";
import { ring } from "./stories/Tray";
import { useStories } from "@/lib/stories";
import Report, { block, type Flag } from "./Report";
import { db } from "@/lib/supabase";
import { PROFILE_TAGS } from "@/lib/badges";
import { bannerImage, squareImage } from "@/lib/image";
import { useStudio } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { placeOf, SITE } from "@/lib/social";
import { BadgeCheck, Lock, Star } from "lucide-react";
import { ringStyle, themeStyle, tint, track, usePremium, type Item, type Style } from "@/lib/premium";

type Extras = { founding?: number | null; champion?: { year: number; country: string; id: string } | null; vision?: { id: string; country: string } | null; book?: boolean; club?: string | null; tier?: string; ultra?: boolean; style?: Partial<Style> | null; portfolio?: { headline: string; releases: Item[]; wins: Item[]; links: Item[] } | null; pins?: string[]; locked?: number; spotlight?: string | null };
type P = { id: string; name: string; role: string; official?: boolean; avatar: string; banner?: string; tags: string[]; badges: string[]; bio: string; pronouns: string; location: string };
const card = "rounded-[24px] border border-white/[.07] bg-[#15111e] p-4", field = "w-full rounded-lg bg-line px-3 py-2";

// What this artist has coming up. Hidden when there's nothing on.
function Gigs({ who }: { who: string }) {
  const [list, setList] = useState<{ id: string; title: string; venue: string; town: string; starts_at: string }[]>([]);
  useEffect(() => { db?.from("gigs").select("id,title,venue,town,starts_at").eq("author", who).eq("status", "approved").gte("starts_at", new Date().toISOString()).order("starts_at").limit(5).then(({ data }) => setList(data ?? [])); }, [who]);
  return list.length ? <section className={`${card} !p-5`}><h2 className="mb-1 text-lg font-semibold">Upcoming gigs</h2><ul>{list.map((g) => <li key={g.id} className="border-t border-line first:border-0"><Link href={`/gigs?id=${g.id}`} className="flex flex-wrap items-baseline gap-x-4 py-3 hover:underline"><b className="min-w-0 flex-1 basis-40 break-words">{g.title}</b><span className="text-slate-300">{g.venue}, {g.town}</span><span className="text-slate-400">{new Date(g.starts_at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span></Link></li>)}</ul></section> : null;
}
// Everything on a profile is stored in the database, so it survives updates and works on every device.
export default function ProfileView({ id = "" }: { id?: string }) {
  const [me, setMe] = useState(""), [p, setP] = useState<P | null>(), [draft, setDraft] = useState<P | null>(null);
  const [counts, setCounts] = useState([0, 0, 0]), [follow, setFollow] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const [flag, setFlag] = useState<Flag | null>(null), [streak, setStreak] = useState(0);
  const [x, setX] = useState<Extras>({}), saved = usePremium((s) => s.style);
  const story = useStories((s) => s.rings.find((r) => r.id === p?.id)), loadStories = useStories((s) => s.load); useEffect(() => { loadStories(); }, [loadStories, id]);
  const staff = useAuth((s) => !!s.user && s.admins.includes(s.user));
  const load = useCallback(async () => {
    if (!db) return setP(null);
    const uid = (await db.auth.getSession()).data.session?.user.id ?? "", who = id || uid;
    setMe(uid);
    if (!who) return setP(null);
    const { data, error } = await db.from("profiles").select("id,name,role,official,avatar,banner,tags,badges,bio,pronouns,location").eq("id", who).maybeSingle();
    if (error) { setNote(`Couldn’t load this profile: ${error.message}`); return setP(null); }
    setP(data as P | null);
    const n = async (table: string, column: string) => (await db!.from(table).select("*", { count: "exact", head: true }).eq(column, who)).count ?? 0;
    setCounts(await Promise.all([n("posts", "author"), n("follows", "followed"), n("follows", "follower")]));
    db.rpc("profile_extras", { who }).then(({ data: d }) => setX((d as Extras) ?? {})); if (uid && uid !== who) track("visit", [who]);
    db.rpc("practice_streak", { who }).then(({ data: d }) => setStreak(Number(d) || 0));
    if (uid && uid !== who) setFollow(!!(await db.from("follows").select("followed").match({ follower: uid, followed: who }).maybeSingle()).data);
  }, [id]);
  useEffect(() => { load(); addEventListener("musi-pins", load); return () => removeEventListener("musi-pins", load); }, [load, saved]);

  if (p === undefined) return <p className="p-6">Loading profile…</p>;
  if (!p) return <main className="mx-auto max-w-xl space-y-3 p-6 text-center"><img src="/mascot/think.svg" alt="" className="mx-auto h-32" /><p>{note || "We couldn’t find that profile."}</p><Link href="/community" className="chip mx-auto w-fit !bg-purple">Back to Community</Link></main>;
  const mine = p.id === me, musi = !!p.official && staff && !mine, edit = mine || musi; // Admins look after the official Musi account.

  const save = async (change: Partial<P>) => {
    setBusy(true); setNote("Saving…");
    if (musi) {
      const { error } = await db!.rpc("edit_musi", { changes: change });
      setBusy(false);
      if (error) { setNote(`Not saved: ${error.message}`); return false; }
      await load(); setNote("Saved. Everyone sees the new Musi profile."); return true;
    }
    const { data, error } = await db!.from("profiles").update(change).eq("id", me).select("id");
    setBusy(false);
    if (error || !data?.length) { setNote(`Not saved: ${error?.message ?? "please sign in again."}`); return false; }
    const next = { ...p, ...change };
    setP(next); setNote("Saved to your account.");
    useStudio.setState({ me: { ...useStudio.getState().me, name: next.name, avatar: next.avatar || undefined, bio: next.bio, pronouns: next.pronouns, location: next.location, tags: next.tags } });
    return true;
  };
  const finish = async (e: React.FormEvent) => {
    e.preventDefault(); if (!draft) return;
    const name = draft.name.trim();
    if (!name) return setNote("Your name can’t be empty.");
    if (musi ? await save({ bio: draft.bio.trim(), location: draft.location.trim() }) : await save({ name, bio: draft.bio.trim(), pronouns: draft.pronouns.trim(), location: draft.location.trim() })) setDraft(null);
  };
  const toggleFollow = async () => {
    setBusy(true);
    const { error } = follow ? await db!.from("follows").delete().match({ follower: me, followed: p.id }) : await db!.from("follows").insert({ followed: p.id });
    setBusy(false);
    if (error) return setNote(`That didn’t work: ${error.message}`);
    setFollow(!follow); setCounts(([a, b, c]) => [a, b + (follow ? -1 : 1), c]);
  };
  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      <section className={`th overflow-hidden rounded-[24px] border border-white/[.07] ${x.style?.theme ? "" : "bg-[#15111e]"}`}>{x.style?.theme && <div className={`th-bg t-${x.style.theme}`} style={themeStyle(x.style)} />}
        <div className="relative aspect-[3/1] max-h-64 w-full bg-cover bg-center" style={{ backgroundImage: `${x.style?.theme ? "" : "linear-gradient(#0000 55%,#15111e),"}url(${p.banner || "/art/purple.jpg"})` }}>{edit && <div className="absolute right-3 top-3 flex gap-2"><label className="chip cursor-pointer !bg-black/60">{p.banner ? "Change banner" : "Add a banner"}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { await save({ banner: await bannerImage(f) }); } catch { setNote("Try a JPG or PNG picture."); } }} /></label>{p.banner && <button disabled={busy} className="chip !bg-black/60" onClick={() => save({ banner: "" })}>Remove</button>}</div>}</div>
        <div className="relative -mt-14 flex flex-wrap items-end gap-x-4 gap-y-4 px-5 pb-5">
          <div className="text-center"><span className={`fr ${x.champion ? "fr-gold" : x.style?.frame ? `fr-${x.style.frame}` : ""}`} style={x.style?.frame === "spin" ? ringStyle(x.style.ring, x.style.speed) : undefined}>{story ? <button aria-label={mine ? "Watch your story" : `Watch ${p.name}’s story`} onClick={() => useStories.setState({ open: p.id })} className={`block rounded-full p-1 ${ring(mine || !!story.fresh)}`}><span className="block rounded-full border-4 border-[#15111e]"><Avatar src={p.avatar || undefined} name={p.name} className="h-28 w-28 text-4xl !ring-0" /></span></button> : <Avatar src={p.avatar || undefined} name={p.name} className="h-28 w-28 text-4xl" />}</span>
            {edit && <label className="mt-2 block cursor-pointer text-teal">Change photo<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { await save({ avatar: await squareImage(f, 256) }); } catch { setNote("Try a JPG or PNG picture."); } }} /></label>}
            {musi && p.avatar.startsWith("data:image/jpeg") && <button disabled={busy} className="text-xs text-slate-400 underline" onClick={() => save({ avatar: "" })}>Use the Musi logo</button>}</div>
          <div className="w-full min-w-0 sm:order-3">
            <h1 className={`text-[1.75rem] font-bold leading-tight [overflow-wrap:break-word] sm:text-4xl ${x.style?.font ? `f-${x.style.font}` : ""}`} style={{ color: tint(x.style) }}>{p.name}</h1>
            {(p.pronouns || p.location) && <p className="mt-1 flex flex-wrap gap-x-2 text-slate-400">{p.pronouns && <span>{p.pronouns}</span>}{p.pronouns && p.location && <span aria-hidden>·</span>}{p.location && <span>{p.location}</span>}</p>}
            <p className="mt-2 flex flex-wrap gap-x-4 text-slate-300">{["posts", "followers", "following"].map((l, i) => <span key={l}><b className="text-white">{counts[i]}</b> {l}</span>)}{streak > 1 && <span className="text-amber-300">{streak}-day practice streak</span>}</p></div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:order-2 sm:w-auto sm:flex-1 sm:justify-end">
          {mine && !p.official && <button className="rounded-full bg-gradient-to-r from-[#ec4899] to-[#a855f7] px-5 py-2 font-semibold" onClick={() => useStories.setState({ adding: true })}>Add to story</button>}
          {edit && !draft && <button className="rounded-full border border-purple px-5 py-2 font-semibold" onClick={() => { setNote(""); setDraft(p); }}>Edit profile</button>}
          {mine && <Link href="/premium?tab=Make%20it%20yours" className="rounded-full bg-white/10 px-5 py-2 font-semibold">Themes</Link>}
          {!mine && !!me && <button disabled={busy} aria-pressed={follow} className={`rounded-full border border-purple px-6 py-2 font-semibold ${follow ? "" : "bg-purple"}`} onClick={toggleFollow}>{follow ? "Following" : "Follow"}</button>}
          {!mine && !!me && !p.official && <Link href={`/messages?with=${p.id}`} className="rounded-full bg-white/10 px-5 py-2 font-semibold">Message</Link>}
          {mine && x.book && <Link href="/bookings?own=1" className="rounded-full bg-white/10 px-5 py-2 font-semibold">Book</Link>}
          {!mine && !!me && x.book && <Link href={`/bookings?artist=${p.id}`} className="rounded-full bg-white/10 px-5 py-2 font-semibold">Book</Link>}
          {!mine && !!me && !p.official && <div className="flex gap-3 px-1 text-sm text-slate-400"><button className="underline" onClick={async () => { const n = await block(p.id, p.name); if (n) { setNote(n); setFollow(false); } }}>Block</button><button className="underline" onClick={() => setFlag({ kind: "person", id: p.id, name: p.name })}>Report</button></div>}</div>
        </div>
        <div className="space-y-3 px-5 pb-5">
          {draft ? <form onSubmit={finish} className="grid gap-3 sm:grid-cols-2">
            {!musi && <><label className="sm:col-span-2">Name<input required maxLength={40} className={field} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label>Pronouns<input maxLength={40} placeholder="e.g. they/them" className={field} value={draft.pronouns} onChange={(e) => setDraft({ ...draft, pronouns: e.target.value })} /></label></>}
            <label>Location<input maxLength={80} placeholder="Town or city" className={field} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></label>
            <label className="sm:col-span-2">Bio<textarea rows={3} maxLength={500} className={field} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} /></label>
            <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-full bg-purple px-6 py-2 font-semibold">Save profile</button><button type="button" className="chip" onClick={() => { setDraft(null); setNote(""); }}>Cancel</button></div>
          </form> : <p className="whitespace-pre-wrap text-slate-200">{p.bio || (mine ? "Add a bio so people know what you make." : "No bio yet.")}</p>}
          {!!x.portfolio?.links.length && <nav aria-label={`Find ${p.name} on`} className="flex flex-wrap gap-2">{x.portfolio.links.map((r, i) => { const s = placeOf(r.url) ?? SITE; return <a key={i} href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="flex max-w-full items-center gap-2 rounded-2xl px-4 py-2.5 font-semibold text-white ring-1 ring-white/20 hover:brightness-125" style={{ background: s.colour }}><s.icon size={22} aria-hidden className="shrink-0" /><span className="truncate">{s === SITE ? r.title : s.name}</span></a>; })}</nav>}
          <p aria-live="polite" className="text-teal">{note}</p>
          {mine ? <div className="flex flex-wrap items-center gap-2"><span className="text-slate-400">I am a:</span>{PROFILE_TAGS.map((t) => { const on = p.tags.includes(t); return <button key={t} disabled={busy} aria-pressed={on} onClick={() => save({ tags: on ? p.tags.filter((x) => x !== t) : [...p.tags, t] })} className={`chip ${on ? "ring-2 ring-teal" : ""}`}>{t}</button>; })}</div>
            : !!p.tags.length && <p className="text-teal">{p.tags.join(", ")}</p>}
          <Badges list={p.badges} role={p.role} official={p.official} plus={p.official ? "" : x.ultra ? "ultra" : x.tier} full />
          {x.founding && <p className="w-fit rounded-full bg-gradient-to-r from-amber-200 to-amber-500 px-5 py-2.5 font-extrabold text-[#2b1500]">Founding Member #{x.founding}</p>}
          {x.champion && <Link href={`/vision?entry=${x.champion.id}`} className="flex w-fit max-w-full items-center gap-3 rounded-full bg-gradient-to-r from-amber-200 to-amber-500 px-5 py-2.5 font-extrabold text-[#2b1500]"><img src={`/flags/${x.champion.country}.svg`} alt="" className="h-5 w-[30px] rounded-[3px]" />musiVISION World Champion {x.champion.year}</Link>}
          {x.vision && <Link href={`/vision?entry=${x.vision.id}`} className="flex w-fit max-w-full items-center gap-3 rounded-full bg-purple px-5 py-2.5 font-semibold"><img src={`/flags/${x.vision.country}.svg`} alt="" className="h-5 w-[30px] rounded-[3px]" />In musiVISION</Link>}
          {x.club && <Link href={`/discover?tab=clubs&artist=${p.id}`} className="flex w-fit max-w-full items-center gap-2 rounded-full bg-purple/25 px-4 py-2 font-semibold"><BadgeCheck size={18} className="shrink-0" /><span className="truncate">Fan club: {x.club}</span></Link>}
          {x.spotlight && <Link href="/discover?tab=spotlight" className="flex w-fit items-center gap-2 rounded-full bg-amber-300/15 px-4 py-2 font-semibold text-amber-200"><Star size={16} className="fill-amber-300 text-amber-300" />Artist Spotlight, {x.spotlight}</Link>}
        </div>
      </section>
      {x.portfolio && !!(x.portfolio.headline || x.portfolio.releases.length || x.portfolio.wins.length) && <section className={`${card} space-y-4 !p-5`}><h2 className="text-lg font-semibold">{x.portfolio.headline || "Portfolio"}</h2>
        {!!x.portfolio.releases.length && <div><h3 className="mb-2 font-semibold text-slate-300">Releases</h3><ul className="grid gap-2 sm:grid-cols-2">{x.portfolio.releases.map((r, i) => <li key={i} className="flex items-center gap-3 rounded-2xl bg-line/60 px-4 py-3"><span className="min-w-0 flex-1 break-words"><b>{r.title}</b><small className="block text-slate-400">{[r.kind, r.year].filter(Boolean).join(" · ")}</small></span>{r.url && <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="chip" aria-label={`Open ${r.title}`}>Open</a>}</li>)}</ul></div>}
        {!!x.portfolio.wins.length && <div><h3 className="mb-2 font-semibold text-slate-300">Achievements</h3><ul className="space-y-1.5">{x.portfolio.wins.map((r, i) => <li key={i} className="flex gap-2"><Star size={16} className="mt-0.5 shrink-0 text-amber-300" aria-hidden /><span className="break-words">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="underline">{r.title}</a> : r.title}{r.year && <span className="text-slate-400"> · {r.year}</span>}</span></li>)}</ul></div>}</section>}
      {!!me && !p.official && <OnProfile who={p.id} name={p.name} mine={mine} />}
      {p.official && <section className={`${card} space-y-3 !p-5`}><h2 className="text-lg font-semibold">Our partners</h2><Link href="/studio" className="flex flex-wrap items-center gap-3 rounded-2xl bg-gradient-to-br from-[#5b21b6] to-[#1e1038] p-4"><span className="mr-auto"><b className="flex items-center gap-2 text-xl">Tunio<Tag id="partner" /></b><span className="text-white/80">Our studio partner. Make your song in Tunio, share it on Musi.</span></span><span className="chip !bg-white !px-5 !py-2 font-semibold !text-[#4c1d95]">Get Tunio</span></Link></section>}
      <Gigs who={p.id} />
      <Roadmap who={p.id} mine={mine} />
      {flag && <Report item={flag} onClose={(n) => { setFlag(null); setNote(n); }} />}
      {!!x.pins?.length && <LiveFeed pins={x.pins} by={p.id} compose={false} />}
      {!!x.locked && <Link href="/premium" className={`${card} flex items-center gap-3`}><Lock className="text-purple" /><span className="mr-auto">{p.name} has {x.locked} {x.locked === 1 ? "post" : "posts"} for musi+ members</span><span className="chip !bg-purple">See musi+</span></Link>}
      <LiveFeed key={musi ? p.avatar : "feed"} by={p.id} compose={mine} />
    </main>
  );
}
