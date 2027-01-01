"use client";
import Bones from "@/components/Bones";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Heart, Lock, Pin, ImagePlus, MessageCircle, MoreHorizontal, Play, Send, Trash2, UserPlus, Users, Video, Crown } from "lucide-react";
import Avatar from "./Avatar";
import People, { Rows, usePeople, type Person as Mate } from "./People";
import Report, { block, type Flag } from "./Report";
import Reason, { type Case } from "./Reason";
import { useAuth } from "@/lib/auth";
import Badges, { Official } from "./Badges";
import ClipRecorder, { type Clip } from "./ClipRecorder";
import { db } from "@/lib/supabase";
import { fitImage } from "@/lib/image";
import { dropVideo, putVideo, readVideo, videoUrl, type Film } from "@/lib/video";
import { dropSong, LONG, NORMAL, putSong, songUrl } from "@/lib/audio";
import { track, usePremium } from "@/lib/premium";
import { findSpotify, NAMES, useSpotify } from "@/lib/spotify";
import { useStudio } from "@/lib/store";
import StickerPicker, { Sticker } from "./premium/Sticker";

type Person = { name: string; plus: string; halo: string; role: string; official: boolean; tags: string[]; badges: string[] };
export const KINDS = [["post", "Post", ""], ["idea", "Idea spark", "Share a riff, beat or lyric for others to build on"], ["feedback", "Feedback wanted", "Say what you want feedback on"], ["collab", "Looking for", "Who do you need? e.g. a vocalist for an indie track"], ["practice", "Practice", "What did you practise today?"], ["story", "Behind the track", "Tell the story behind the song"]] as const;
type Row = { id: string; plus_only: boolean; people: { person: string; kind: string; ok: boolean; profiles: { name: string } | null }[]; reactions: { member: string; sticker: string }[]; author: string; kind: string; audio: string; video: string; parent: string | null; body: string; created_at: string; profiles: Person | null; likes: { author: string }[]; comments: { id: string; body: string; author: string; created_at: string; profiles: { name: string; official: boolean } | null }[] };
type Props = { one?: boolean; pins?: string[]; tag?: string; by?: string; following?: boolean; swipe?: boolean; compose?: boolean; savedOnly?: boolean; songs?: boolean; videos?: boolean; kind?: string; forYou?: boolean };
const PAGE = 15, REASONS = ["Harassment or hate", "Spam", "Stolen music or images", "Other rule break"];
const ago = (iso: string) => { const s = (Date.now() - new Date(iso).getTime()) / 1000; return s < 60 ? "Just now" : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : s < 604800 ? `${Math.floor(s / 86400)}d ago` : new Date(iso).toLocaleDateString([], { dateStyle: "medium" }); };
const like = (v: string) => v.replace(/[\\%_]/g, "\\$&");
// Hashtags become links, and so does "@Name" for anyone tagged in the post.
const Text = ({ body, people = [] }: { body: string; people?: Row["people"] }) => <>{body.split(new RegExp(`(#[\\p{L}\\p{N}_]+${people.map((x) => x.profiles?.name).filter(Boolean).sort((a, b) => b!.length - a!.length).map((n) => `|@${n!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).join("")})`, "gu")).map((part, i) => people.some((x) => part === `@${x.profiles?.name}`) ? <Link key={i} href={`/user?id=${people.find((x) => part === `@${x.profiles?.name}`)!.person}`} className="font-semibold text-purple hover:underline">{part}</Link> : part.startsWith("#") && part.length > 1 ? <Link key={i} href={`/community?tag=${encodeURIComponent(part.slice(1).toLowerCase())}`} className="text-purple hover:underline">{part}</Link> : part)}</>;

export default function LiveFeed({ tag = "", by = "", following = false, swipe = false, compose = true, savedOnly = false, songs = false, videos = false, kind = "", pins, one = false, forYou = false }: Props) {
  const order = useRef<string[]>([]), began = useRef(new Date().toISOString());
  const [type, setType] = useState("post"), [clip, setClip] = useState<Clip | null>(null), [film, setFilm] = useState<Film | null>(null), [parent, setParent] = useState<Row | null>(null), form = useRef<HTMLFormElement>(null);
  const [rows, setRows] = useState<Row[]>([]), [fed, setFed] = useState(false), [me, setMe] = useState(""), [limit, setLimit] = useState(PAGE), [more, setMore] = useState(false);
  const [images, setImages] = useState<Record<string, string>>({}), [faces, setFaces] = useState<Record<string, string>>({});
  const [menu, setMenu] = useState(""), [open, setOpen] = useState(""), [saved, setSaved] = useState<string[]>([]), [shown, setShown] = useState("");
  const [text, setText] = useState(""), [image, setImage] = useState(""), [note, setNote] = useState("Loading posts…"), [busy, setBusy] = useState(false);
  const [tags, setTags] = useState<Mate[]>([]), [mates, setMates] = useState<Mate[]>([]), [adding, setAdding] = useState(""), at = text.match(/(?:^|\s)@([\p{L}\p{N}][\p{L}\p{N} ._-]{0,30})$/u)?.[1] ?? "", hints = usePeople(tags.some((t) => at.startsWith(t.name)) ? "" : at);
  const staff = useAuth((s) => !!s.user && s.admins.includes(s.user)), [item, setItem] = useState<Case | null>(null), [flag, setFlag] = useState<Flag | null>(null);
  const tier = usePremium((s) => s.tier), myPins = usePremium((s) => s.pins), next = useStudio((s) => !!s.prefs.autoplay) && usePremium.getState().early.includes("autoplay"), [only, setOnly] = useState(false), pinKey = pins?.join(",");
  const have = useRef({ images: new Set<string>(), faces: new Set<string>() });
  useEffect(() => { try { setSaved(JSON.parse(localStorage.getItem("musi-saved") || "[]")); } catch {} }, []);

  const load = useCallback(async () => {
    if (!db) return;
    const user = (await db.auth.getSession()).data.session?.user;
    if (!user) return setNote("Sign in to see and share posts.");
    setMe(user.id);
    let query = db.from("posts").select("id,author,kind,audio,video,parent,body,created_at,plus_only,reactions(member,sticker),people:post_people(person,kind,ok,profiles(name)),profiles!posts_author_fkey(name,role,official,tags,badges,plus,halo),likes(author),comments(id,body,author,created_at,profiles(name,official))").eq("removed", false);
    if (by && !one) { const { data: t } = pins ? { data: [] } : await db.from("post_people").select("post").match({ person: by, kind: "together", ok: true }).limit(200); query = t?.length ? query.or(`author.eq.${by},id.in.(${t.map((x) => x.post).join(",")})`) : query.eq("author", by); }
    if (songs) query = query.neq("audio", "");
    if (videos) query = query.neq("video", "");
    if (kind) query = query.eq("kind", kind);
    if (tag) query = query.ilike("body", `%#${like(tag)}%`);
    if (pinKey !== undefined) query = query.in("id", pinKey.split(","));
    if (following) {
      const { data: f } = await db.from("follows").select("followed").eq("follower", user.id);
      if (!f?.length) { setRows([]); setMore(false); return setNote("Follow people to see their posts here."); }
      query = query.in("author", f.map((x) => x.followed));
    }
    if (savedOnly) {
      let ids: string[] = []; try { ids = JSON.parse(localStorage.getItem("musi-saved") || "[]"); } catch {}
      if (!ids.length) { setFed(true); setRows([]); setMore(false); return setNote("Tap the bookmark on a post to keep it here."); }
      query = query.in("id", ids);
    }
    // "For you" is put in order by the database. What's already on screen stays put, so posts never jump about while you read.
    let picks: string[] = [];
    if (forYou && !kind && !tag) { const { data: f } = await db.rpc("feed_for_you", { lim: limit + 1 }); picks = ((f ?? []) as string[]).slice(0, 150); if (picks.length) query = query.in("id", picks); }
    const { data, error } = await query.order("created_at", { ascending: false }).limit(limit + 1);
    if (error) { setFed(true); return setNote(`Couldn’t load posts: ${error.message}`); }
    const got = data as unknown as Row[];
    if (picks.length) {
      const was = order.current, fresh = picks.filter((x) => !was.includes(x)), at = Object.fromEntries(got.map((p) => [p.id, p.created_at])), early = was.length ? fresh.filter((x) => at[x] > began.current).sort((a, b) => at[b].localeCompare(at[a])) : [];
      order.current = [...early, ...was, ...fresh.filter((x) => !early.includes(x))]; got.sort((a, b) => order.current.indexOf(a.id) - order.current.indexOf(b.id));
    }
    const list = got.slice(0, limit);
    list.forEach((p) => p.comments.sort((a, b) => a.created_at.localeCompare(b.created_at)));
    setFed(true); setRows(list); setMore(data.length > limit); setNote((n) => list.length ? (n === "Posted!" || n.startsWith("Reported") ? n : "") : songs ? "No songs yet. Make one in Tunio, then upload it from the Studio page." : videos ? "No videos yet. Post the first one!" : one ? "That post isn’t here any more." : "No posts here yet.");
    // Pictures are big, so each one is fetched once instead of on every refresh.
    const pics = list.map((p) => p.id).filter((x) => !have.current.images.has(x)), people = Array.from(new Set(list.flatMap((p) => [p.author, ...p.comments.map((c) => c.author)]))).filter((x) => !have.current.faces.has(x));
    if (pics.length) { const { data: d } = await db.from("posts").select("id,image").in("id", pics); if (d) { d.forEach((x) => have.current.images.add(x.id)); setImages((o) => ({ ...o, ...Object.fromEntries(d.map((x) => [x.id, x.image])) })); } }
    if (people.length) { const { data: d } = await db.from("profiles").select("id,avatar").in("id", people); if (d) { d.forEach((x) => have.current.faces.add(x.id)); setFaces((o) => ({ ...o, ...Object.fromEntries(d.map((x) => [x.id, x.avatar])) })); } }
  }, [by, tag, following, savedOnly, songs, videos, kind, limit, pinKey, one, forYou]);
  useEffect(() => {
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 40000);
    return () => clearInterval(t);
  }, [load]);

  const run = async (q: PromiseLike<{ error: { message: string; code?: string } | null }>) => {
    const { error } = await q; await load();
    if (error) setNote(error.code === "23505" ? "You’ve already done that." : `That didn’t work: ${error.message}`);
    return !error;
  };
  const share = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy || (!text.trim() && !image && !clip && !film)) return;
    setBusy(true);
    let audio = "", video = "";
    if (film) {
      setNote("Uploading your video. Keep this page open…");
      const { path, error } = await putVideo(me, film); if (error) { setBusy(false); return setNote(`Your video didn’t upload: ${error.message}`); } video = path;
    }
    if (clip) {
      const { path, error } = await putSong(me, clip.blob, clip.ext, clip.type); audio = path;
      if (error) { setBusy(false); return setNote(`Your clip didn’t upload: ${error.message}`); }
    }
    const id = crypto.randomUUID();
    if (await run(db!.from("posts").insert({ id, body: text.trim() || (film ? "🎬" : clip ? "🎵" : "📷"), image: film ? film.poster : image, audio, ...(video ? { video } : {}), kind: type, parent: parent?.id ?? null, ...(only && tier === "artist" ? { plus_only: true } : {}) }))) { setText(""); setImage(""); setClip(null); if (film) URL.revokeObjectURL(film.url); setFilm(null); setParent(null); setType("post"); setOnly(false); setNote("Posted!");
      const tagged = tags.map((t) => t.id);
      if (tagged.length || mates.length) { const { error } = await db!.rpc("add_people", { p: id, tags: tagged, together: mates.map((m) => m.id) }); await load(); setNote(error ? `Your post is up, but nobody was added: ${error.message}` : mates.length ? `Posted! ${mates.map((m) => m.name).join(" and ")} will be asked to share it with you.` : "Posted!"); }
      setTags([]); setMates([]); setAdding(""); }
    else { if (audio) await dropSong(audio); if (video) await dropVideo(video); }
    setBusy(false);
  };
  const drop = async (p: Row) => { if (await run(db!.from("posts").delete().eq("id", p.id)) ) { if (p.audio) await dropSong(p.audio); if (p.video) await dropVideo(p.video); } };
  const build = (p: Row) => { setParent(p); setType("idea"); form.current?.scrollIntoView({ behavior: "smooth", block: "center" }); form.current?.querySelector("textarea")?.focus({ preventScroll: true }); };
  const pin = async (p: Row, on: boolean) => { const { error } = await db!.rpc("pin_post", { p: p.id, on_: on }); await usePremium.getState().load(); setNote(error?.message ?? (on ? "Pinned to your profile." : "Unpinned.")); dispatchEvent(new Event("musi-pins")); };
  const react = (p: Row, sticker: string) => { const mine = p.reactions?.find((r) => r.member === me); run((async () => { if (mine) { const r = await db!.from("reactions").delete().match({ post: p.id, member: me }); if (r.error || mine.sticker === sticker) return r; } return db!.from("reactions").insert({ post: p.id, sticker }); })()); };
  // Counted once someone has really listened, not just pressed play.
  const heard = (p: Row, a: HTMLAudioElement) => { if (a.currentTime > 5 && !a.dataset.heard) { a.dataset.heard = "1"; track("play", [p.id]); } };
  const hint = KINDS.find((k) => k[0] === type)![2];
  const toggleLike = (p: Row) => {
    const on = p.likes.some((l) => l.author === me);
    setRows((r) => r.map((x) => (x.id === p.id ? { ...x, likes: on ? x.likes.filter((l) => l.author !== me) : [...x.likes, { author: me }] } : x)));
    run(on ? db!.from("likes").delete().match({ post: p.id, author: me }) : db!.from("likes").insert({ post: p.id }));
  };
  const save = (id: string) => { const n = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]; setSaved(n); try { localStorage.setItem("musi-saved", JSON.stringify(n)); } catch {} };
  const sharePost = async (p: Row, who: string) => {
    const words = `${who} on Musi: ${p.body}`;
    try { if (navigator.share) return await navigator.share({ text: words }); await navigator.clipboard.writeText(words); setNote("Copied to share."); }
    catch (e) { if ((e as Error).name !== "AbortError") setNote("Couldn’t copy."); }
  };
  return (
    <section className="space-y-4">
      {compose && !swipe && !savedOnly && <form ref={form} onSubmit={share} className="rounded-[24px] border border-white/[.07] bg-[#15111e] p-4 focus-within:border-purple/60">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">{KINDS.map(([k, l]) => <button key={k} type="button" aria-pressed={type === k} onClick={() => setType(k)} className={`shrink-0 rounded-full px-3 py-1 text-xs ${type === k ? "bg-purple font-semibold" : "bg-line"}`}>{l}</button>)}</div>
        {parent && <p className="mb-2 flex items-center gap-2 rounded-lg bg-purple/20 px-3 py-2">Building on {parent.profiles?.name}’s idea<button type="button" className="ml-auto underline" onClick={() => setParent(null)}>Cancel</button></p>}
        <textarea aria-label="New post" rows={2} maxLength={1000} placeholder={hint || "Share something with everyone… add #hashtags"} value={text} onChange={(e) => setText(e.target.value)} className="w-full resize-none bg-transparent text-base [outline:none!important]" />
        {!!hints?.length && at && <div className="mb-3"><p className="mb-1 text-sm text-slate-400">Tag someone</p><Rows list={hints} onPick={(m) => { setText(`${text.slice(0, text.length - at.length)}${m.name} `); if (!tags.some((t) => t.id === m.id) && tags.length < 10) setTags([...tags, m]); }} /></div>}
        <div className="mb-3 flex flex-wrap gap-2"><button type="button" aria-expanded={adding === "tag"} className={`chip ${adding === "tag" || tags.length ? "!bg-purple/50" : ""}`} onClick={() => setAdding(adding === "tag" ? "" : "tag")}><UserPlus size={16} />{tags.length ? `Tagged ${tags.length}` : "Tag people"}</button><button type="button" aria-expanded={adding === "mate"} className={`chip ${adding === "mate" || mates.length ? "!bg-purple/50" : ""}`} onClick={() => setAdding(adding === "mate" ? "" : "mate")}><Users size={16} />{mates.length ? `With ${mates.map((m) => m.name).join(" and ")}` : "Post together"}</button></div>
        {adding === "tag" && <People label="Tag people" hint="They’ll get a notification. You can also type @ and their name." max={10} list={tags} set={setTags} />}
        {adding === "mate" && <People label="Post together" hint="When they say yes, the post shows both names and goes on both profiles." max={3} list={mates} set={setMates} />}
        {image && <div className="relative mb-3 w-fit"><img src={image} alt="Preview" className="max-h-56 rounded-xl" /><button type="button" aria-label="Remove photo" onClick={() => setImage("")} className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5"><Trash2 size={16} /></button></div>}
        {film && <div className="relative mb-3 w-fit"><video controls playsInline src={film.url} poster={film.poster} className="max-h-72 max-w-full rounded-xl" /><button type="button" aria-label="Remove video" onClick={() => { URL.revokeObjectURL(film.url); setFilm(null); }} className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5"><Trash2 size={16} /></button></div>}
        {!film && <ClipRecorder max={tier === "artist" ? LONG : NORMAL} clip={clip} onClip={setClip} onNote={setNote} />}
        {(clip || film) && <p className="mb-2 text-xs text-slate-400">Only share music and videos you made or have permission to use.</p>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-3">{!film && <label className="flex cursor-pointer items-center gap-2 text-purple"><ImagePlus size={20} />Photo<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { setImage(await fitImage(f)); } catch { setNote("Try a JPG or PNG picture."); } }} /></label>}
          {!film && !image && !clip && <label className="flex cursor-pointer items-center gap-2 text-purple"><Video size={20} />Video<input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setNote("Getting your video ready…"); try { setFilm(await readVideo(f)); setNote(""); } catch (x) { setNote((x as Error).message); } }} /></label>}
          {tier === "artist" && <label title="Only musi+ members will see it" className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold focus-within:ring-2 ${only ? "bg-purple" : "bg-line text-slate-200"}`}><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} className="sr-only" aria-label="Only for musi+ members" /><Crown size={14} />musi+ only</label>}{text.length > 800 && <span className="text-xs text-slate-400">{1000 - text.length} left</span>}<span className="ml-auto hidden sm:block" /><button disabled={busy || (!text.trim() && !image && !clip && !film)} className="rounded-full bg-purple px-7 py-2 font-semibold disabled:opacity-40 max-sm:min-w-[40%] max-sm:flex-1 max-sm:py-2.5">{busy ? "Posting…" : "Post"}</button></div></form>}
      <Bones note={!rows.length && !fed ? "Loading…" : note} tall className="text-purple" />
      <div className={swipe ? "h-[calc(100dvh-11rem)] snap-y snap-mandatory space-y-3 overflow-y-auto rounded-2xl" : "space-y-4"}>
        {rows.map((p) => { const liked = p.likes.some((l) => l.author === me), who = p.profiles?.name ?? "Member", pic = images[p.id], label = KINDS.find((k) => k[0] === p.kind && k[0] !== "post")?.[1], to = `/user?id=${p.author}`, crew = (p.people ?? []).filter((x) => x.kind === "together" && x.ok), withs = (p.people ?? []).filter((x) => x.kind === "tag"), ask = (p.people ?? []).find((x) => x.kind === "together" && !x.ok && x.person === me), waiting = p.author === me ? (p.people ?? []).filter((x) => x.kind === "together" && !x.ok) : [], inIt = (p.people ?? []).some((x) => x.person === me && x.ok); return (
          <article key={p.id} className={`overflow-hidden rounded-[24px] border border-white/[.07] bg-[#15111e] ${swipe ? "flex h-full snap-start flex-col" : ""}`}>
            <header className="relative flex items-center gap-3 p-4"><Link href={to} aria-label={`${who}’s profile`}><Avatar src={faces[p.author] || undefined} name={who} className="h-12 w-12" halo={p.profiles?.halo} /></Link>
              <div className="mr-auto min-w-0"><p className="flex flex-wrap items-center gap-1 font-semibold"><Link href={to} className="truncate hover:underline">{who}</Link>{crew.map((x, i) => <span key={x.person} className="flex min-w-0 gap-1"><span className="font-normal text-slate-400">{i === crew.length - 1 ? "and" : ","}</span><Link href={`/user?id=${x.person}`} className="truncate hover:underline">{x.profiles?.name}</Link></span>)}<Badges list={p.profiles?.badges ?? []} role={p.profiles?.role} official={p.profiles?.official} plus={p.profiles?.plus} /></p><p className="truncate text-xs text-slate-400"><time dateTime={p.created_at} title={new Date(p.created_at).toLocaleString()}>{ago(p.created_at)}</time>{!!p.profiles?.tags?.length && ` · ${p.profiles.tags.join(" · ")}`}</p></div>
              <button aria-label="Post options" aria-expanded={menu === p.id} className="p-2" onClick={() => setMenu(menu === p.id ? "" : p.id)}><MoreHorizontal /></button>
              {menu === p.id && <div className="glass absolute right-4 top-14 z-10 flex flex-col items-start gap-2 p-3">{inIt && <button onClick={() => { setMenu(""); run(db!.from("post_people").delete().match({ post: p.id, person: me })); }}>{crew.some((x) => x.person === me) ? "Take this off my profile" : "Remove my tag"}</button>}{p.profiles?.official && p.author !== me ? <>{staff && <button className="font-semibold text-red-400" onClick={() => { setMenu(""); setItem({ kind: "remove", id: p.id, name: who }); }}>Remove this post</button>}{!staff && <span className="text-slate-400">Posted by the Musi team</span>}</> : p.author === me ? <><button onClick={() => { setMenu(""); pin(p, !myPins.includes(p.id)); }}>{myPins.includes(p.id) ? "Unpin from my profile" : "Pin to my profile"}</button><button className="text-red-400" onClick={() => { if (confirm("Delete this post?")) drop(p); setMenu(""); }}>Delete post</button></>
                : <>{staff && p.profiles?.role !== "founder" && <><button className="font-semibold text-red-400" onClick={() => { setMenu(""); setItem({ kind: "remove", id: p.id, name: who }); }}>Remove this post</button><button className="font-semibold text-red-400" onClick={() => { setMenu(""); setItem({ kind: "ban", id: p.author, name: who }); }}>Ban {who}</button></>}{REASONS.map((reason) => <button key={reason} onClick={async () => { setMenu(""); if (await run(db!.from("reports").insert({ post: p.id, reason }))) setNote("Reported to the admins. Thank you."); }}>Report: {reason}</button>)}<button onClick={async () => { setMenu(""); const n = await block(p.author, who); if (n) load().then(() => setNote(n)); }}>Block {who}</button></>}</div>}</header>
            {ask && <div className="mx-4 mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-purple/25 p-3"><p className="mr-auto"><b>{who} wants to share this post with you.</b><span className="block text-sm text-slate-300">Say yes and it goes on your profile too, with both your names.</span></p><button className="rounded-full bg-purple px-5 py-2 font-semibold" onClick={() => run(db!.rpc("answer_together", { p: p.id, yes: true }))}>Yes</button><button className="chip !px-4 !py-2" onClick={() => run(db!.rpc("answer_together", { p: p.id, yes: false }))}>No thanks</button></div>}
            {!!waiting.length && <p className="px-4 pb-3 text-sm text-slate-400">Waiting for {waiting.map((x) => x.profiles?.name).join(" and ")} to say yes.</p>}
            {p.video ? <div className={`bg-black ${swipe ? "min-h-0 flex-1" : ""}`}><video controls playsInline preload="none" poster={pic || undefined} src={videoUrl(p.video)} aria-label={`Video by ${who}`} className={`w-full object-contain ${swipe ? "h-full" : "max-h-[560px] min-h-56"}`} onPlay={(e) => document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((a) => { if (a !== e.currentTarget && !a.srcObject) a.pause(); })} /></div> : pic ? <button className={`block w-full bg-black ${swipe ? "min-h-0 flex-1" : ""}`} aria-label="View photo" onClick={() => setShown(pic)} onDoubleClick={() => { setShown(""); if (!liked) toggleLike(p); }}><img src={pic} alt="" className={`w-full object-contain ${swipe ? "h-full" : "max-h-[560px]"}`} /></button> : swipe && <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-gradient-to-br from-purple/40 to-fuchsia-950 p-8 text-center text-2xl font-bold"><p className="whitespace-pre-wrap break-words"><Text body={p.body} people={p.people} /></p></div>}
            <div className={`space-y-3 p-4 ${swipe && open === p.id ? "max-h-[50%] overflow-y-auto" : ""}`}>
              {(label || p.parent || p.plus_only || (pins && !one)) && <p className="flex flex-wrap gap-2 text-xs">{label && <span className="rounded-full bg-purple/25 px-3 py-1 font-semibold text-purple">{label}</span>}{pins && !one && <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><Pin size={12} />Pinned</span>}{p.plus_only && <span className="flex items-center gap-1 rounded-full bg-purple/25 px-3 py-1 font-semibold text-purple"><Lock size={12} />musi+ members only</span>}{p.parent && <span className="rounded-full bg-teal/20 px-3 py-1 text-teal">Builds on {rows.find((x) => x.id === p.parent)?.profiles?.name ?? "another member"}’s idea</span>}</p>}
              {p.audio && <audio controls preload="none" className="h-11 w-full" src={songUrl(p.audio)} onTimeUpdate={(e) => heard(p, e.currentTarget)} onEnded={(e) => { if (!next) return; const all = Array.from(document.querySelectorAll<HTMLAudioElement>("article audio")), n = all[all.indexOf(e.currentTarget) + 1]; n?.play().catch(() => {}); n?.scrollIntoView({ block: "center", behavior: "smooth" }); }} onPlay={(e) => document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((a) => { if (a !== e.currentTarget && !a.srcObject) a.pause(); })} />}
              {!["📷", "🎵", "🎬"].includes(p.body) && (!swipe || pic || p.video) && <p className={`whitespace-pre-wrap break-words text-base ${swipe ? "line-clamp-3" : ""}`}><Text body={p.body} people={p.people} /></p>}
              {!!withs.length && <p className="text-sm text-slate-400">With {withs.map((x, i) => <span key={x.person}>{i > 0 && (i === withs.length - 1 ? " and " : ", ")}<Link href={`/user?id=${x.person}`} className="font-semibold text-slate-200 hover:underline">{x.profiles?.name}</Link></span>)}</p>}
              {(() => { const r = findSpotify(p.body); return r && <button className="flex w-full items-center gap-3 rounded-2xl bg-line p-3 text-left hover:bg-white/10" onClick={() => useSpotify.getState().play(r)}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-purple"><Play size={20} /></span><span><b className="block">Listen here</b><small className="text-slate-400">{NAMES[r.kind]} on Spotify</small></span></button>; })()}
              <div className="flex items-center gap-5">
                <button aria-label="Like" aria-pressed={liked} className="flex items-center gap-2" onClick={() => toggleLike(p)}><Heart className={liked ? "fill-pink-500 text-pink-500" : ""} />{p.likes.length}</button>
                <button aria-label="Comments" aria-expanded={open === p.id} className="flex items-center gap-2" onClick={() => setOpen(open === p.id ? "" : p.id)}><MessageCircle />{p.comments.length}</button>
                <StickerPicker label="React with a sticker" onPick={(s) => react(p, s)} />
                {p.kind === "idea" && compose && !swipe && <button className="rounded-full border border-teal px-3 py-1 text-teal" onClick={() => build(p)}>Build on this</button>}
                <button aria-label="Share" onClick={() => sharePost(p, who)}><Send /></button>
                <button aria-label="Save post" aria-pressed={saved.includes(p.id)} className="ml-auto" onClick={() => save(p.id)}><Bookmark className={saved.includes(p.id) ? "fill-purple text-purple" : ""} /></button></div>
              {!!p.reactions?.length && <div className="flex flex-wrap gap-2">{Array.from(new Set(p.reactions.map((r) => r.sticker))).map((s) => { const n = p.reactions.filter((r) => r.sticker === s), on = n.some((r) => r.member === me); return <button key={s} disabled={!tier && !on} aria-pressed={on} aria-label={`${s} sticker, ${n.length}`} onClick={() => react(p, s)} className={`flex items-center gap-1 rounded-full py-0.5 pl-1 pr-3 ${on ? "bg-purple/40 ring-1 ring-purple" : "bg-line"}`}><Sticker id={s} size={34} />{n.length}</button>; })}</div>}
              {open === p.id && <div className="space-y-3 border-t border-line pt-3">{p.comments.map((c) => <div key={c.id} className="flex items-start gap-2 text-slate-300"><Avatar src={faces[c.author] || undefined} name={c.profiles?.name ?? "Member"} className="h-7 w-7 text-xs" /><p className="min-w-0 flex-1 break-words"><Link href={`/user?id=${c.author}`} className="mr-2 font-semibold text-white">{c.profiles?.name}</Link>{c.profiles?.official && <span className="mr-2 inline-flex align-middle"><Official /></span>}{c.body}</p>{c.author !== me && <button className="text-xs text-slate-500 underline" onClick={() => setFlag({ kind: "comment", id: c.id, name: `${c.profiles?.name}’s comment` })}>Report</button>}{c.author === me && <button aria-label="Delete comment" className="text-slate-500" onClick={() => run(db!.from("comments").delete().eq("id", c.id))}><Trash2 size={14} /></button>}</div>)}
                <form onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget, input = f.elements[0] as HTMLInputElement, body = input.value.trim(), asMusi = staff && (f.elements.namedItem("musi") as HTMLInputElement)?.checked; if (body && await run(asMusi ? db!.rpc("reply_as_musi", { p: p.id, words: body }) : db!.from("comments").insert({ post: p.id, body }))) f.reset(); }} className="flex flex-wrap gap-2"><input aria-label="Comment" maxLength={500} placeholder="Add a comment…" className="min-w-0 flex-1 rounded-full bg-line px-4 py-2" /><button className="rounded-full bg-purple px-4 font-semibold">Send</button>{staff && <label className="flex w-full items-center gap-2 text-xs text-slate-400"><input type="checkbox" name="musi" />Reply as Musi</label>}</form></div>}
            </div>
          </article>); })}
        {more && <button className={`chip mx-auto !px-6 !py-2 ${swipe ? "snap-start" : ""}`} onClick={() => setLimit(limit + PAGE)}>Load more posts</button>}
      </div>
      {flag && <Report item={flag} onClose={(n) => { setFlag(null); setNote(n); }} />}
      {item && <Reason item={item} onClose={(done) => { if (done) load().then(() => setNote(item.kind === "ban" ? `${item.name} is banned.` : "Post removed.")); setItem(null); }} />}
      {shown && <div role="dialog" aria-label="Photo" className="fixed inset-0 z-[90] grid place-items-center bg-black/90 p-4" onClick={() => setShown("")}><img src={shown} alt="Post photo" className="max-h-[90dvh] max-w-full rounded-xl" /><button autoFocus className="chip absolute right-4 top-4 !bg-purple">Close</button></div>}
    </section>
  );
}
