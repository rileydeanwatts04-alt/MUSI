"use client";
import { Score } from "@/components/sig/Score";
import Earned from "@/components/profile/Earned";
import { Gigs, Music, Pictures } from "@/components/profile/Grid";
import { LayoutGrid, Rows3, Share2, Settings as Gear } from "lucide-react";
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
type P = { id: string; name: string; handle?: string | null; role: string; official?: boolean; avatar: string; banner?: string; tags: string[]; badges: string[]; bio: string; pronouns: string; location: string };
const card = "rounded-3xl border border-white/[.07] bg-[#130c20] p-4", field = "w-full rounded-lg bg-line px-3 py-2";

// Everything on a profile is stored in the database, so it survives updates and works on every device.
export default function ProfileView({ id = "" }: { id?: string }) {
  const [me, setMe] = useState(""), [p, setP] = useState<P | null>(), [draft, setDraft] = useState<P | null>(null);
  const [tab, setTab] = useState("Posts"), [wall, setWall] = useState(true), [likes, setLikes] = useState<number | null>(null), [counts, setCounts] = useState([0, 0, 0]), [follow, setFollow] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const [flag, setFlag] = useState<Flag | null>(null), [streak, setStreak] = useState(0);
  const [x, setX] = useState<Extras>({}), saved = usePremium((s) => s.style);
  const story = useStories((s) => s.rings.find((r) => r.id === p?.id)), loadStories = useStories((s) => s.load); useEffect(() => { loadStories(); }, [loadStories, id]);
  const staff = useAuth((s) => !!s.user && s.admins.includes(s.user));
  const load = useCallback(async () => {
    if (!db) return setP(null);
    const uid = (await db.auth.getSession()).data.session?.user.id ?? "", who = id || uid;
    setMe(uid);
    if (!who) return setP(null);
    const { data, error } = await db.from("profiles").select("id,name,handle,role,official,avatar,banner,tags,badges,bio,pronouns,location").eq("id", who).maybeSingle();
    if (error) { setNote(`Couldn’t load this profile: ${error.message}`); return setP(null); }
    setP(data as P | null);
    const n = async (table: string, column: string) => (await db!.from(table).select("*", { count: "exact", head: true }).eq(column, who)).count ?? 0;
    setCounts(await Promise.all([n("posts", "author"), n("follows", "followed"), n("follows", "follower")]));
    db.from("likes").select("post,posts!inner(author)", { count: "exact", head: true }).eq("posts.author", who).then(({ count }) => setLikes(count ?? 0));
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
    <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <section className={`th relative overflow-hidden rounded-3xl ${x.style?.theme ? "" : "bg-gradient-to-b from-[#150c26] to-[#0c0716]"}`}>{x.style?.theme && <div className={`th-bg t-${x.style.theme}`} style={themeStyle(x.style)} />}
        <div aria-hidden className="absolute inset-x-0 top-0 h-52 overflow-hidden sm:h-72">{p.banner ? <img src={p.banner} alt="" className="h-full w-full object-cover" /> : <Score id={p.id} className="h-full w-full opacity-70" />}<span className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0e0819]/30 to-[#0e0819]" style={x.style?.theme ? { background: "linear-gradient(transparent 50%,#0007)" } : undefined} /></div>
        {edit && <div className="absolute right-3 top-3 flex gap-2"><label className="chip cursor-pointer !bg-black/60">{p.banner ? "Change banner" : "Add a banner"}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { await save({ banner: await bannerImage(f) }); } catch { setNote("Try a JPG or PNG picture."); } }} /></label>{p.banner && <button disabled={busy} className="chip !bg-black/60" onClick={() => save({ banner: "" })}>Remove</button>}</div>}
        <div className="relative flex flex-col items-center px-5 pt-24 text-center sm:pt-40"><span className={`fr ${x.champion ? "fr-gold" : x.style?.frame ? `fr-${x.style.frame}` : ""}`} style={x.style?.frame === "spin" ? ringStyle(x.style.ring, x.style.speed) : undefined}>{story ? <button aria-label={mine ? "Watch your story" : `Watch ${p.name}’s story`} onClick={() => useStories.setState({ open: p.id })} className={`block rounded-full p-1 ${ring(mine || !!story.fresh)}`}><span className="block rounded-full border-4 border-[#130c20]"><Avatar src={p.avatar || undefined} name={p.name} className="h-28 w-28 text-4xl !ring-0" /></span></button> : <Avatar src={p.avatar || undefined} name={p.name} className="h-28 w-28 text-4xl" />}</span>
            {edit && <label className="mt-2 block cursor-pointer text-sm text-white underline">Change photo<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { await save({ avatar: await squareImage(f, 256) }); } catch { setNote("Try a JPG or PNG picture."); } }} /></label>}
            {musi && p.avatar.startsWith("data:image/jpeg") && <button disabled={busy} className="text-xs text-slate-400 underline" onClick={() => save({ avatar: "" })}>Use the Musi logo</button>}
            <h1 className={`mt-3 max-w-full !text-[1.9rem] !leading-tight [overflow-wrap:anywhere] sm:!text-[2.6rem] ${x.style?.font ? `f-${x.style.font}` : ""}`} style={{ color: tint(x.style) }}>{p.name}{p.badges.includes("verified") && <span className="ml-2 inline-block align-middle"><Badges list={["verified"]} max={0} /></span>}</h1>
            {(p.handle || p.pronouns || p.location) && <p className="mt-1 flex flex-wrap justify-center gap-x-3 text-slate-300">{p.handle && <span>@{p.handle}</span>}{p.pronouns && <span>{p.pronouns}</span>}{p.location && <span>{p.location}</span>}</p>}
            {!draft && <p className="mt-3 max-w-lg whitespace-pre-wrap text-base leading-snug text-slate-100">{p.bio || (mine ? "Add a bio so people know what you make." : "")}</p>}
            <dl className="mt-5 grid w-full max-w-sm grid-cols-3">{([["Following", counts[2]], ["Followers", counts[1]], ["Likes", likes]] as const).map(([l, n]) => <div key={l} className="flex flex-col-reverse"><dt className="text-sm text-slate-300">{l}</dt><dd className="text-xl font-bold">{n === null ? "" : Intl.NumberFormat("en-GB", { notation: n > 9999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n)}</dd></div>)}</dl>{streak > 1 && <p className="mt-3 text-amber-300">{streak}-day practice streak</p>}
          <div className="mt-5 flex w-full max-w-lg flex-wrap items-center justify-center gap-2">
          {(mine ? !p.official : musi) && <button className="rounded-xl bg-white/10 px-5 py-3 font-semibold" onClick={() => useStories.setState({ adding: true, asMusi: musi })}>Add to story</button>}
          {edit && !draft && <button className="order-first flex-1 basis-28 rounded-xl bg-purple px-5 py-3 font-semibold" onClick={() => { setNote(""); setDraft(p); }}>Edit profile</button>}
          {mine && <Link href="/premium?tab=Make%20it%20yours" className="rounded-xl bg-white/10 px-5 py-3 font-semibold">Themes</Link>}
          {!mine && !!me && <button disabled={busy} aria-pressed={follow} className={`flex-1 basis-28 rounded-xl px-6 py-3 font-semibold ${follow ? "bg-white/10 !text-white" : "bg-purple"}`} onClick={toggleFollow}>{follow ? "Following" : "Follow"}</button>}
          {!mine && !!me && !p.official && <Link href={`/messages?with=${p.id}`} className="rounded-xl bg-white/10 px-5 py-3 font-semibold">Message</Link>}
          {mine && x.book && <Link href="/bookings?own=1" className="rounded-xl bg-white/10 px-5 py-3 font-semibold">Book</Link>}
          {!mine && !!me && x.book && <Link href={`/bookings?artist=${p.id}`} className="rounded-xl bg-white/10 px-5 py-3 font-semibold">Book</Link>}
          {!mine && !!me && !p.official && <div className="order-last flex w-full justify-center gap-5 pt-1 text-sm text-slate-400"><button className="underline" onClick={async () => { const n = await block(p.id, p.name); if (n) { setNote(n); setFollow(false); } }}>Block</button><button className="underline" onClick={() => setFlag({ kind: "person", id: p.id, name: p.name })}>Report</button></div>}
          {!p.official && <button aria-label="Share profile" className="press grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10" onClick={async () => { const url = `https://rileydeanwatts04-alt.github.io/MUSI/app/user/?id=${p.id}`; try { if (navigator.share) return await navigator.share({ title: `${p.name} on Musi`, url }); await navigator.clipboard.writeText(url); setNote("Link copied."); } catch (e) { if ((e as Error).name !== "AbortError") setNote("Couldn’t share that."); } }}><Share2 size={20} /></button>}{mine && <Link href="/settings" aria-label="Settings" className="press grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10"><Gear size={20} /></Link>}</div></div>
        <div className="relative flex flex-col items-center space-y-4 p-5 text-center sm:px-8 sm:pb-8">
          {draft ? <form onSubmit={finish} className="grid w-full max-w-2xl gap-3 text-left sm:grid-cols-2">
            {!musi && <><label className="sm:col-span-2">Name<input required maxLength={40} className={field} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label>Pronouns<input maxLength={40} placeholder="e.g. they/them" className={field} value={draft.pronouns} onChange={(e) => setDraft({ ...draft, pronouns: e.target.value })} /></label></>}
            <label>Location<input maxLength={80} placeholder="Town or city" className={field} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></label>
            <label className="sm:col-span-2">Bio<textarea rows={3} maxLength={500} className={field} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} /></label>
            <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-lg bg-purple px-6 py-2 font-semibold">Save profile</button><button type="button" className="chip" onClick={() => { setDraft(null); setNote(""); }}>Cancel</button></div>
          </form> : null}
          {!!x.portfolio?.links.length && <nav aria-label={`Find ${p.name} on`} className="flex flex-wrap justify-center gap-2">{x.portfolio.links.map((r, i) => { const s = placeOf(r.url) ?? SITE; return <a key={i} href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="flex max-w-full items-center gap-2 rounded-2xl px-4 py-2.5 font-semibold text-white ring-1 ring-white/20 hover:brightness-125" style={{ background: s.colour }}><s.icon size={22} aria-hidden className="shrink-0" /><span className="truncate">{s === SITE ? r.title : s.name}</span></a>; })}</nav>}
          <p aria-live="polite" className="text-teal">{note}</p>
          {mine && draft ? <div className="flex flex-wrap items-center justify-center gap-2"><span className="text-slate-400">I am a:</span>{PROFILE_TAGS.map((t) => { const on = p.tags.includes(t); return <button key={t} disabled={busy} aria-pressed={on} onClick={() => save({ tags: on ? p.tags.filter((x) => x !== t) : [...p.tags, t] })} className={`chip ${on ? "!bg-purple" : ""}`}>{t}</button>; })}</div>
            : !!p.tags.length && <p className="text-slate-300">{p.tags.join(", ")}</p>}
          <Badges list={p.badges} role={p.role} official={p.official} plus={p.official ? "" : x.ultra ? "ultra" : x.tier} full />
          {x.founding && <p className="w-fit rounded-lg bg-amber-300 px-5 py-2.5 font-extrabold text-[#2b1500]">Founding Member #{x.founding}</p>}
          {x.champion && <Link href={`/vision?entry=${x.champion.id}`} className="flex w-fit max-w-full items-center gap-3 rounded-lg bg-amber-300 px-5 py-2.5 font-extrabold text-[#2b1500]"><img src={`/flags/${x.champion.country}.svg`} alt="" className="h-5 w-[30px] rounded-[3px]" />musiVISION World Champion {x.champion.year}</Link>}
          {x.vision && <Link href={`/vision?entry=${x.vision.id}`} className="flex w-fit max-w-full items-center gap-3 rounded-lg bg-purple px-5 py-2.5 font-semibold"><img src={`/flags/${x.vision.country}.svg`} alt="" className="h-5 w-[30px] rounded-[3px]" />In musiVISION</Link>}
          {x.club && <Link href={`/discover?tab=clubs&artist=${p.id}`} className="flex w-fit max-w-full items-center gap-2 rounded-lg bg-purple/25 px-4 py-2 font-semibold"><BadgeCheck size={18} className="shrink-0" /><span className="truncate">Fan club: {x.club}</span></Link>}
          {x.spotlight && <Link href="/discover?tab=spotlight" className="flex w-fit items-center gap-2 rounded-lg bg-amber-300/15 px-4 py-2 font-semibold text-amber-200"><Star size={16} className="fill-amber-300 text-amber-300" />Artist Spotlight, {x.spotlight}</Link>}
        </div>
      </section>
      <div className="mx-auto w-full max-w-3xl space-y-5"><nav aria-label={`${p.name}’s page`} className="tabs flex justify-between overflow-x-auto">{["Posts", "Music", "Gigs", "About"].map((t) => <button key={t} aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>{t}</button>)}</nav>
      {tab === "Posts" && <><div className="flex items-center justify-between"><p className="text-slate-400">{counts[0]} {counts[0] === 1 ? "post" : "posts"}</p><div className="flex gap-1">{([[true, "Pictures", LayoutGrid], [false, "All posts", Rows3]] as const).map(([v, n, Icon]) => <button key={n} aria-label={n} aria-pressed={wall === v} onClick={() => setWall(v)} className={`grid h-10 w-10 place-items-center rounded-lg ${wall === v ? "text-purple" : "text-slate-500"}`}><Icon size={21} /></button>)}</div></div>
      {wall ? <Pictures who={p.id} onEmpty={() => setWall(false)} /> : <>{!!x.pins?.length && <LiveFeed pins={x.pins} by={p.id} compose={false} />}
      {!!x.locked && <Link href="/premium" className={`${card} flex items-center gap-3`}><Lock className="text-purple" /><span className="mr-auto">{p.name} has {x.locked} {x.locked === 1 ? "post" : "posts"} for musi+ members</span><span className="chip !bg-purple">See musi+</span></Link>}
      <LiveFeed key={musi ? p.avatar : "feed"} by={p.id} compose={mine} /></>}</>}
      {tab === "Music" && <Music who={p.id} name={p.name} mine={mine} />}{tab === "Gigs" && <Gigs who={p.id} name={p.name} mine={mine} />}
      {tab === "About" && <div className="space-y-5">{!!me && !p.official && <Earned who={p.id} mine={mine} />}{x.portfolio && !!(x.portfolio.headline || x.portfolio.releases.length || x.portfolio.wins.length) && <section className={`${card} space-y-4 !p-5`}><h2 className="text-lg font-semibold">{x.portfolio.headline || "Portfolio"}</h2>
        {!!x.portfolio.releases.length && <div><h3 className="mb-2 font-semibold text-slate-300">Releases</h3><ul className="grid gap-2 sm:grid-cols-2">{x.portfolio.releases.map((r, i) => <li key={i} className="flex items-center gap-3 rounded-2xl bg-line/60 px-4 py-3"><span className="min-w-0 flex-1 break-words"><b>{r.title}</b><small className="block text-slate-400">{[r.kind, r.year].filter(Boolean).join(" · ")}</small></span>{r.url && <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="chip" aria-label={`Open ${r.title}`}>Open</a>}</li>)}</ul></div>}
        {!!x.portfolio.wins.length && <div><h3 className="mb-2 font-semibold text-slate-300">Achievements</h3><ul className="space-y-1.5">{x.portfolio.wins.map((r, i) => <li key={i} className="flex gap-2"><Star size={16} className="mt-0.5 shrink-0 text-amber-300" aria-hidden /><span className="break-words">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="underline">{r.title}</a> : r.title}{r.year && <span className="text-slate-400"> · {r.year}</span>}</span></li>)}</ul></div>}</section>}
      {!!me && !p.official && <OnProfile who={p.id} name={p.name} mine={mine} />}
      {p.official && <section className={`${card} space-y-3 !p-5`}><h2 className="text-lg font-semibold">Our partners</h2><Link href="/studio" className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#5b21b6] p-4"><span className="mr-auto"><b className="flex items-center gap-2 text-xl">Tunio<Tag id="partner" /></b><span className="text-white/80">Our studio partner. Make your song in Tunio, share it on Musi.</span></span><span className="chip !bg-white !px-5 !py-2 font-semibold !text-[#4c1d95]">Get Tunio</span></Link></section>}
      <Roadmap who={p.id} mine={mine} />
</div>}</div>
      {flag && <Report item={flag} onClose={(n) => { setFlag(null); setNote(n); }} />}
    </main>
  );
}
