"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Avatar from "./Avatar";
import Badges from "./Badges";
import LiveFeed from "./LiveFeed";
import Roadmap from "./Roadmap";
import Report, { block, type Flag } from "./Report";
import { db } from "@/lib/supabase";
import { PROFILE_TAGS } from "@/lib/badges";
import { bannerImage, squareImage } from "@/lib/image";
import { useStudio } from "@/lib/store";
import { useAuth } from "@/lib/auth";

type P = { id: string; name: string; role: string; official?: boolean; avatar: string; banner?: string; tags: string[]; badges: string[]; bio: string; pronouns: string; location: string };
const card = "rounded-3xl border border-white/[.07] bg-[#15111e] p-4", field = "w-full rounded-lg bg-line px-3 py-2";

// Everything on a profile is stored in the database, so it survives updates and works on every device.
export default function ProfileView({ id = "" }: { id?: string }) {
  const [me, setMe] = useState(""), [p, setP] = useState<P | null>(), [draft, setDraft] = useState<P | null>(null);
  const [counts, setCounts] = useState([0, 0, 0]), [follow, setFollow] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const [flag, setFlag] = useState<Flag | null>(null), [streak, setStreak] = useState(0);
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
    db.rpc("practice_streak", { who }).then(({ data: d }) => setStreak(Number(d) || 0));
    if (uid && uid !== who) setFollow(!!(await db.from("follows").select("followed").match({ follower: uid, followed: who }).maybeSingle()).data);
  }, [id]);
  useEffect(() => { load(); }, [load]);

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
      <section className="overflow-hidden rounded-3xl border border-white/[.07] bg-[#15111e]">
        <div className="relative aspect-[3/1] max-h-64 w-full bg-cover bg-center" style={{ backgroundImage: `linear-gradient(#0000 55%,#15111e),url(${p.banner || "/art/purple.jpg"})` }}>{edit && <div className="absolute right-3 top-3 flex gap-2"><label className="chip cursor-pointer !bg-black/60">{p.banner ? "Change banner" : "Add a banner"}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { await save({ banner: await bannerImage(f) }); } catch { setNote("Try a JPG or PNG picture."); } }} /></label>{p.banner && <button disabled={busy} className="chip !bg-black/60" onClick={() => save({ banner: "" })}>Remove</button>}</div>}</div>
        <div className="relative -mt-14 flex flex-wrap items-end gap-x-4 gap-y-2 px-5 pb-5">
          <div className="text-center"><Avatar src={p.avatar || undefined} name={p.name} className="h-28 w-28 text-4xl" />
            {edit && <label className="mt-2 block cursor-pointer text-teal">Change photo<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { await save({ avatar: await squareImage(f, 256) }); } catch { setNote("Try a JPG or PNG picture."); } }} /></label>}
            {musi && p.avatar.startsWith("data:image/jpeg") && <button disabled={busy} className="text-xs text-slate-400 underline" onClick={() => save({ avatar: "" })}>Use the Musi logo</button>}</div>
          <div className="mr-auto min-w-[180px] flex-1 sm:pt-14">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold sm:text-3xl">{p.name}{p.pronouns && <span className="text-sm font-normal text-slate-400">{p.pronouns}</span>}</h1>
            {p.location && <p className="text-slate-400">{p.location}</p>}
            <p className="mt-1 flex flex-wrap gap-x-4 text-slate-300">{["posts", "followers", "following"].map((l, i) => <span key={l}><b className="text-white">{counts[i]}</b> {l}</span>)}{streak > 1 && <span className="text-amber-300">🔥 {streak}-day practice streak</span>}</p></div>
          {edit && !draft && <button className="rounded-full border border-purple px-5 py-2 font-semibold" onClick={() => { setNote(""); setDraft(p); }}>Edit profile</button>}
          {!mine && !!me && <button disabled={busy} aria-pressed={follow} className={`rounded-full border border-purple px-6 py-2 font-semibold ${follow ? "" : "bg-purple"}`} onClick={toggleFollow}>{follow ? "Following" : "Follow"}</button>}
          {!mine && !!me && !p.official && <div className="flex gap-3 pb-2 text-sm text-slate-400"><button className="underline" onClick={async () => { const n = await block(p.id, p.name); if (n) { setNote(n); setFollow(false); } }}>Block</button><button className="underline" onClick={() => setFlag({ kind: "person", id: p.id, name: p.name })}>Report</button></div>}
        </div>
        <div className="space-y-3 px-5 pb-5">
          {draft ? <form onSubmit={finish} className="grid gap-3 sm:grid-cols-2">
            {!musi && <><label className="sm:col-span-2">Name<input required maxLength={40} className={field} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label>Pronouns<input maxLength={40} placeholder="e.g. they/them" className={field} value={draft.pronouns} onChange={(e) => setDraft({ ...draft, pronouns: e.target.value })} /></label></>}
            <label>Location<input maxLength={80} placeholder="Town or city" className={field} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></label>
            <label className="sm:col-span-2">Bio<textarea rows={3} maxLength={500} className={field} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} /></label>
            <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-full bg-purple px-6 py-2 font-semibold">Save profile</button><button type="button" className="chip" onClick={() => { setDraft(null); setNote(""); }}>Cancel</button></div>
          </form> : <p className="whitespace-pre-wrap text-slate-200">{p.bio || (mine ? "Add a bio so people know what you make." : "No bio yet.")}</p>}
          <p aria-live="polite" className="text-teal">{note}</p>
          {mine ? <div className="flex flex-wrap items-center gap-2"><span className="text-slate-400">I am a:</span>{PROFILE_TAGS.map((t) => { const on = p.tags.includes(t); return <button key={t} disabled={busy} aria-pressed={on} onClick={() => save({ tags: on ? p.tags.filter((x) => x !== t) : [...p.tags, t] })} className={`chip ${on ? "ring-2 ring-teal" : ""}`}>{t}</button>; })}</div>
            : !!p.tags.length && <p className="text-teal">{p.tags.join(" · ")}</p>}
          <Badges list={p.badges} role={p.role} official={p.official} full />
        </div>
      </section>
      <Roadmap who={p.id} mine={mine} />
      {flag && <Report item={flag} onClose={(n) => { setFlag(null); setNote(n); }} />}
      <LiveFeed key={musi ? p.avatar : "feed"} by={p.id} compose={mine} />
    </main>
  );
}
