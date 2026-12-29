"use client";
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import Badges from "@/components/Badges";
import LiveFeed from "@/components/LiveFeed";
import { db } from "@/lib/supabase";
import Avatar from "@/components/Avatar";
import { NewPost, PostCard } from "@/components/Posts";
import { squareImage } from "@/lib/image";
import Projects from "@/components/Projects";
import { pause, preview } from "@/lib/engine";
import { useStudio } from "@/lib/store";
import { PROFILE_TAGS } from "@/lib/badges";

const tracks = [["Midnight Drive", "Lo-Fi Hip Hop", "#4ADE80", 90], ["Electric Dreams", "Synthwave", "#E879F9", 110], ["Weightless", "Ambient", "#FB923C", 80], ["Back & Forth", "Trap Soul", "#22D3EE", 140]] as const;
const tabs = ["Posts", "Tracks", "Projects", "Collaborations", "About"] as const;
const card = "rounded-xl border border-line bg-panel p-4";

export default function Profile({ params }: { params: { username: string } }) {
  const s = useStudio(), mine = params.username === "me";
  const name = mine ? s.me.name || "You" : decodeURIComponent(params.username);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Posts");
  const [editing, setEditing] = useState(false), [follow, setFollow] = useState(false);
  const [remote, setRemote] = useState<{ avatar?: string; tags: string[]; badges: string[] }>({ tags: [], badges: [] });
  useEffect(() => {
    pause();
    if (!db) return;
    if (!mine) { setRemote({ tags: [], badges: [] }); return; }
    db.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return;
      const { data } = await db!.from("profiles").select("avatar,tags,badges").eq("id", session.user.id).maybeSingle();
      setRemote({ avatar: data?.avatar || undefined, tags: data?.tags ?? [], badges: data?.badges ?? [] });
    });
  }, [mine]);
  const save = async (patch: { avatar?: string; tags?: string[] }) => {
    const next = { ...remote, ...patch };
    setRemote(next);
    if (!db) return;
    const { data: { session } } = await db.auth.getSession();
    if (!session) return;
    const { error } = await db.from("profiles").update({ ...(patch.avatar !== undefined ? { avatar: patch.avatar } : {}), ...(patch.tags ? { tags: patch.tags } : {}) }).eq("id", session.user.id);
    if (error) alert("Couldn't save: " + error.message);
  };
  const toggleTag = (t: string) => {
    const cur = s.me.tags ?? [], tags = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t];
    s.set({ me: { ...s.me, tags } });
    save({ tags });
  };
  return (
    <main className="mx-auto max-w-4xl space-y-5 p-6">
      <div className="flex flex-wrap items-center gap-5">
        <div className="text-center"><Avatar src={remote.avatar ?? s.me.avatar} name={name} className="h-32 w-32 text-5xl" />
          {mine && <label className="mt-2 block cursor-pointer text-teal">Change photo<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) try { const avatar = await squareImage(f, 256); s.set({ me: { ...useStudio.getState().me, avatar } }); save({ avatar }); } catch { alert("That picture couldn’t be saved."); } }} /></label>}</div>
        <div className="flex-1">
          {editing ? <><input aria-label="Name" className="block rounded bg-line px-2 py-1 text-2xl" value={s.me.name} onChange={(e) => s.set({ me: { ...s.me, name: e.target.value } })} />
            {(["pronouns", "location"] as const).map((k) => <input key={k} aria-label={k} placeholder={k === "pronouns" ? "Pronouns (e.g. she/her)" : "Location"} className="mr-2 mt-2 rounded bg-line px-2 py-1" value={s.me[k] ?? ""} onChange={(e) => s.set({ me: { ...s.me, [k]: e.target.value } })} />)}
            <textarea aria-label="Bio" className="mt-2 w-full rounded bg-line p-2" value={s.me.bio} onChange={(e) => s.set({ me: { ...s.me, bio: e.target.value } })} /></>
            : <><h1 className="text-3xl font-bold">{name}</h1>{!!(mine ? s.me.tags : remote.tags)?.length && <p className="mt-1 flex flex-wrap gap-1">{(mine ? s.me.tags : remote.tags)!.map((t) => <span key={t} className="rounded-full bg-teal/20 px-3 py-0.5 text-xs text-teal ring-1 ring-teal/40">{t}</span>)}</p>}{mine && <p className="text-sm text-slate-400">{[s.me.pronouns, s.me.location].filter(Boolean).join(" · ")}</p>}<p className="text-slate-300">{mine ? s.me.bio : "Sample musician profile."}</p></>}
          <p className="mt-2 text-slate-400"><b className="text-white">{mine ? s.posts.length : 0}</b> posts</p>
        </div>
        <button className="rounded-full border border-purple px-4 py-2" onClick={() => (mine ? setEditing(!editing) : setFollow(!follow))}>{mine ? (editing ? "Done" : "Edit Profile") : follow ? "Following" : "Follow"}</button>
      </div>
      <Badges list={mine ? remote.badges : undefined} who={mine ? "me" : name} size="h-20 w-20" />
      {mine && <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-slate-400">I am a:</span>{PROFILE_TAGS.map((t) => <button key={t} aria-pressed={!!s.me.tags?.includes(t)} onClick={() => toggleTag(t)} className={`chip ${s.me.tags?.includes(t) ? "ring-2 ring-teal" : ""}`}>{t}</button>)}</div>}
      <div className="flex flex-wrap gap-2">{["Music Production", "Mixing", "Sound Design", "Melody", "Piano", "Drums"].map((t) => <span key={t} className="rounded-full bg-line px-3 py-1">{t}</span>)}</div>
      <div className="flex gap-6 border-b border-line">{tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={`border-b-2 pb-2 ${tab === t ? "border-purple" : "border-transparent text-slate-400"}`}>{t}</button>)}</div>
      {tab === "Posts" && (mine ? db ? <LiveFeed mine /> : <div className="mx-auto max-w-xl space-y-4"><NewPost />{s.posts.map((p, i) => <PostCard key={p.id ?? i} post={p} />)}</div> : <p className={card}>No posts yet.</p>)}
      {tab === "Tracks" && <div className="grid gap-3 sm:grid-cols-2">{tracks.map(([n, g, c, bpm]) => (
        <div key={n} className={`${card} flex items-center gap-3`}><button aria-label={`Play ${n}`} onClick={() => preview(c, bpm)} className="rounded-full bg-purple p-3"><Play size={16} /></button><div><b>{n}</b><p className="text-slate-400">{g} · sample</p></div></div>))}</div>}
      {tab === "Projects" && <div className={`${card} space-y-2`}>{mine ? <Projects /> : <p>No public projects.</p>}</div>}
      {tab === "Collaborations" && <p className={card}>Sample: “Electric Dreams” with Maya Solis.</p>}
      {tab === "About" && <p className={card}>{mine ? s.me.bio : "Sample musician profile."}</p>}
    </main>
  );
}
