"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Card, { FIELDS, ROLES, type Collab } from "@/components/collab/Card";
import Detail, { FIT } from "@/components/collab/Detail";
import Form, { type Draft } from "@/components/collab/Form";
import PresetGrid from "@/components/studio/PresetGrid";
import { FX, keyName, PRESETS, type Bundle } from "@/lib/music";
import { saveVersion } from "@/lib/shared";
import { useStudio } from "@/lib/store";
import { db } from "@/lib/supabase";

const Row = ({ title, text, list }: { title: string; text?: string; list: Collab[] }) => !list.length ? null : <section className="space-y-3"><div><h2 className="text-xl font-semibold">{title}</h2>{text && <p className="text-slate-400">{text}</p>}</div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((c) => <Card key={c.id} c={c} />)}</div></section>;
function Hub() {
  const params = useSearchParams(), id = params.get("id"), from = params.get("new"), router = useRouter(), s = useStudio();
  const [all, setAll] = useState<Collab[]>([]), [me, setMe] = useState(""), [tags, setTags] = useState<string[]>([]), [invites, setInvites] = useState<string[]>([]), [note, setNote] = useState("Loading collabs…"), [making, setMaking] = useState<{ start: Partial<Draft>; bundle?: Bundle; project?: string } | null>(null), [role, setRole] = useState(""), [genre, setGenre] = useState(""), [presets, setPresets] = useState(false);
  const load = useCallback(async () => {
    if (!db) return; const uid = (await db.auth.getSession()).data.session?.user.id ?? ""; setMe(uid);
    const [a, p, r] = await Promise.all([db.from("collabs").select(FIELDS).order("updated_at", { ascending: false }).limit(200), db.from("profiles").select("tags").eq("id", uid).maybeSingle(), db.from("collab_requests").select("collab").eq("person", uid).eq("kind", "invite")]);
    if (a.error) return setNote(`Couldn’t load collabs: ${a.error.message}`); setAll(a.data as unknown as Collab[]); setTags(p.data?.tags ?? []); setInvites((r.data ?? []).map((x) => x.collab)); setNote("");
  }, []);
  useEffect(() => { if (!id) load(); }, [load, id]);
  useEffect(() => { const p = from && useStudio.getState().projects.find((x) => x.id === from); if (p) setMaking({ start: { title: p.name, bpm: p.bpm, genre: p.music?.genre ?? "", music_key: keyName(p.music) }, project: p.id }); }, [from]);
  if (id) return <Detail key={id} id={id} />;
  const mine = (c: Collab) => c.collab_members.some((m) => m.member === me), open = all.filter((c) => c.status === "open" && !mine(c) && c.privacy !== "private"), fits = (c: Collab) => c.roles.some((r) => (FIT[r] ?? [r]).some((t) => tags.includes(t))) || PRESETS.some((p) => p.genre === c.genre && tags.includes(p.genre)), week = Date.now() - 7 * 864e5;
  const recommended = open.filter(fits).slice(0, 3), trending = open.filter((c) => c.collab_members.length > 1 && new Date(c.updated_at).getTime() > week).sort((a, b) => b.collab_members.length - a.collab_members.length).slice(0, 3), shown = open.filter((c) => (!role || c.roles.includes(role)) && (!genre || c.genre === genre));
  const create = async (d: Draft) => {
    const { data, error } = await db!.from("collabs").insert(d).select("id").single(); if (error) return error.code === "42501" ? "You can have up to 20 open collabs. Finish or delete one first." : error.message;
    const link = data.id as string, p = making?.project && s.projects.find((x) => x.id === making.project);
    if (p) { s.open(p); useStudio.setState({ collab: link, base: undefined }); } else if (making?.bundle) s.start({ ...making.bundle, name: d.title, bpm: d.bpm }, { collab: link }); else s.start({ name: d.title, bpm: d.bpm, music: { genre: d.genre || "Trap", root: 0, minor: true }, tracks: [], fx: FX }, { collab: link });
    if (p || making?.bundle) try { await saveVersion(link, "First version"); } catch (e) { alert(`The collab is ready, but the project wasn’t saved to it: ${(e as Error).message}`); }
    router.push(`/collaborate?id=${link}`);
  };
  return (
    <main className="mx-auto max-w-6xl space-y-7 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h1 className="text-3xl font-bold">Collabs</h1><p className="text-slate-300">Find the people your song is missing, and finish it together.</p></div><button className="chip !px-5 !py-2" onClick={() => setPresets(!presets)}>{presets ? "Hide presets" : "Start from a preset"}</button><button className="chip !bg-purple !px-5 !py-2" onClick={() => setMaking({ start: {} })}>New collab</button></div>
      {making && <Form key={making.project ?? making.bundle?.name ?? "new"} start={making.start} label="Create collab" onSave={create} onCancel={() => { setMaking(null); if (from) router.replace("/collaborate"); }} />}
      {presets && !making && <PresetGrid action="Use in new collab" onUse={(b) => { setMaking({ start: { title: b.name, bpm: b.bpm, genre: b.music.genre, music_key: keyName(b.music) }, bundle: b }); scrollTo(0, 0); }} />}
      <p aria-live="polite" className="text-slate-400 empty:hidden">{note}</p>
      <Row title="You’re invited" list={all.filter((c) => invites.includes(c.id))} />
      <Row title="Your active collabs" list={all.filter((c) => mine(c) && c.status === "open")} />
      <Row title="Recommended for you" text="They need someone with the tags on your profile." list={recommended} />
      <Row title="Trending" text="Growing this week." list={trending} />
      {!note && <section className="space-y-3"><div className="flex flex-wrap items-center gap-2"><h2 className="mr-auto text-xl font-semibold">Open collabs</h2><select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} className="rounded-xl bg-line px-3"><option value="">Any role</option>{ROLES.map((r) => <option key={r}>{r}</option>)}</select><select aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)} className="rounded-xl bg-line px-3"><option value="">Any genre</option>{PRESETS.map((p) => <option key={p.genre}>{p.genre}</option>)}</select></div>
        {shown.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{shown.map((c) => <Card key={c.id} c={c} />)}</div> : <p className="text-slate-400">{role || genre ? "Nothing matches that yet." : "No open collabs yet. Start the first one!"}</p>}</section>}
      <Row title="Finished" list={all.filter((c) => c.status === "finished" && (mine(c) || c.privacy !== "private")).slice(0, 6)} />
    </main>
  );
}
export default function Page() { return <Suspense><Hub /></Suspense>; }
