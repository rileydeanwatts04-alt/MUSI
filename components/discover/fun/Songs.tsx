"use client";
import { useEffect, useMemo, useState } from "react";
import { Shuffle, ThumbsDown, Flame } from "lucide-react";
import { HITS, type Hit } from "@/lib/hits";
import { call, type Artist } from "@/lib/explore";
import { CITIES, EMOJI, MIXES, MOODS, STORIES, by, hit, keep, ofDay, shuffle, today } from "@/lib/fun";
import { Face } from "../Radar";
import { Box, Cover, Listen, Player, big, soft } from "./Bits";
type Chart = { mine: Record<string, boolean>; top: { video: string; n: number }[] };
// Judge famous songs. Everyone's votes make the chart, and people who vote alike can find each other in Match.
export function HitMiss({ twins = false }: { twins?: boolean }) {
  const [c, setC] = useState<Chart | null>(null), [deck, setDeck] = useState<Hit[]>([]), [play, setPlay] = useState(false), [note, setNote] = useState(""), [near, setNear] = useState<(Artist & { score: number; same: number })[]>([]), h = deck[0];
  const chart = async () => { const { data, error } = await call<Chart>("hit_chart"); if (error || !data) setNote(error); else setC(data); return data; };
  const match = () => { if (twins) call<typeof near>("hit_twins").then(({ data }) => setNear(data ?? [])); };
  useEffect(() => { chart().then((d) => setDeck(shuffle(HITS.filter((x) => !(x.video in (d?.mine ?? {})))))); match(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const vote = async (hot: boolean) => { setPlay(false); setDeck(deck.slice(1)); const { error } = await call("hit_vote", { v: h.video, hot_: hot }); setNote(error); chart(); match(); };
  const done = Object.keys(c?.mine ?? {}).length, top = (c?.top ?? []).filter((t) => HITS.some((x) => x.video === t.video)).slice(0, 10);
  return <><Box title="Hit or Miss" about={twins ? "Judge some songs and find out who hears music like you do." : "Love it or leave it? Every vote moves the members’ chart below."} colour="#be185d">{h ? <div className="mx-auto max-w-md space-y-4 text-center">{play ? <Player list={[h]} /> : <Listen h={h} onPlay={() => setPlay(true)} />}<div className="grid grid-cols-2 gap-3"><button className={`${soft} flex items-center justify-center gap-2 !py-4 text-lg`} onClick={() => vote(false)}><ThumbsDown />Miss</button><button className={`${big} flex items-center justify-center gap-2 !py-4 text-lg`} onClick={() => vote(true)}><Flame />Hit</button></div><button className="underline" onClick={() => { setPlay(false); setDeck([...deck.slice(1), h]); }}>Skip</button></div> : c && <div className="space-y-3"><p className="text-lg font-bold">You’ve judged every song!</p><button className={big} onClick={() => setDeck(shuffle(HITS))}>Change your mind</button></div>}<p role="status">{note || (done ? `You’ve judged ${done} ${done === 1 ? "song" : "songs"}.` : "")}</p></Box>
    {!twins && !!top.length && <section className="space-y-3"><h2 className="text-xl font-bold">Members’ favourite famous songs</h2><ol className="space-y-2">{top.map((t, i) => { const x = hit(t.video); return <li key={t.video} className="glass flex items-center gap-4 overflow-hidden pr-4"><Cover h={x} className="!w-28 shrink-0" /><b className="text-2xl text-purple">{i + 1}</b><span className="mr-auto min-w-0 py-2"><b className="block break-words">{x.song}</b><span className="text-slate-300">{x.artist}</span></span><span className="shrink-0 font-semibold">{t.n} {t.n === 1 ? "vote" : "votes"}</span></li>; })}</ol></section>}
    {twins && !!near.length && <section className="space-y-3"><h2 className="text-xl font-bold">They hear it like you</h2><div className="grid gap-4 sm:grid-cols-2">{near.map((a) => <Face key={a.id} a={a}><p className="font-semibold">{a.score}% the same on {a.same} songs</p></Face>)}</div></section>}</>;
}
export function Quiz() {
  const [qs, setQs] = useState<typeof EMOJI>([]), [i, setI] = useState(0), [score, setScore] = useState(0), [pick, setPick] = useState(""), [best, setBest] = useState(0), [play, setPlay] = useState(false), q = qs[i];
  const start = () => { setQs(shuffle(EMOJI).slice(0, 10)); setI(0); setScore(0); setPick(""); setPlay(false); }; useEffect(() => { start(); setBest(keep.get("emoji-best", 0)); }, []);
  const four = useMemo(() => (q ? shuffle([hit(q.video), ...shuffle(HITS.filter((h) => h.video !== q.video)).slice(0, 3)]) : []), [q]);
  const say = (v: string) => { if (pick) return; setPick(v); if (v === q.video) { const s = score + 1; setScore(s); if (s > best) { setBest(s); keep.set("emoji-best", s); } } };
  return <Box title="Guess the song" about="Ten songs, told in emojis." colour="#1d4ed8">{q ? <div className="space-y-4"><p className="flex justify-between font-semibold"><span>{i + 1} of 10</span><span>Score {score}</span></p><p className="py-4 text-center text-6xl leading-tight sm:text-7xl">{q.clue}</p><div className="grid gap-3 sm:grid-cols-2">{four.map((h) => <button key={h.video} disabled={!!pick} onClick={() => say(h.video)} className={`rounded-2xl p-4 text-left ${!pick ? "bg-black/40 hover:bg-black/60" : h.video === q.video ? "bg-emerald-600" : h.video === pick ? "bg-red-700" : "bg-black/30 opacity-60"}`}><b className="block">{h.song}</b>{h.artist}</button>)}</div>{pick && <div role="status" className="space-y-3"><p className="text-xl font-bold">{pick === q.video ? "Got it!" : `It was ${hit(q.video).song}.`}</p>{play && <Player list={[hit(q.video)]} />}<div className="flex flex-wrap gap-3"><button autoFocus className={big} onClick={() => { setPick(""); setPlay(false); setI(i + 1); }}>{i < 9 ? "Next" : "See my score"}</button>{!play && <button className={soft} onClick={() => setPlay(true)}>Play it</button>}</div></div>}</div> : !!qs.length && <div className="space-y-4 text-center"><p className="text-6xl font-extrabold">{score}/10</p><p className="text-lg">{score > 8 ? "Unreal. You know your music." : score > 5 ? "Good ears. One more go?" : "Have another go. You’ll get more."} Your best is {best}.</p><button className={big} onClick={start}>Play again</button></div>}</Box>;
}
export function SongStory() {
  const [k, setK] = useState(today() % STORIES.length), [play, setPlay] = useState(false), s = STORIES[k], h = hit(s.video);
  return <Box title={k === today() % STORIES.length ? "Today’s song story" : "Another story"} colour="#0f766e"><div className="grid items-center gap-6 md:grid-cols-2">{play ? <Player list={[h]} /> : <Listen h={h} onPlay={() => setPlay(true)} />}<p className="text-xl leading-relaxed">{s.words}</p></div><button className={`${big} flex items-center gap-2`} onClick={() => { let n = k; while (n === k) n = Math.floor(Math.random() * STORIES.length); setPlay(false); setK(n); }}><Shuffle size={18} />Tell me another</button></Box>;
}
export function Mixes() {
  const [on, setOn] = useState(-1), m = MIXES[on];
  return <section className="space-y-4"><h2 className="text-xl font-bold">Ready to play</h2>{m && <Box title={m[0]} about={m[1]} colour={m[2]}><Player key={on} list={m[3].map(hit)} /></Box>}<div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">{MIXES.map(([name, about, c, l], i) => <button key={name} aria-pressed={on === i} onClick={() => setOn(i)} className={`overflow-hidden rounded-[24px] text-left text-white transition hover:-translate-y-1 motion-reduce:transform-none ${on === i ? "ring-4 ring-white/60" : ""}`} style={{ background: c }}><span className="grid grid-cols-2">{l.slice(0, 4).map((v) => <Cover key={v} h={hit(v)} />)}</span><span className="block p-4"><b className="block text-lg font-extrabold">{name}</b>{about}</span></button>)}</div></section>;
}
export function Mood() {
  const [m, setM] = useState(-1), [n, setN] = useState(0), list = useMemo(() => (m < 0 ? [] : shuffle(MOODS[m][1]).map(hit)), [m, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Box title="How are you feeling?" about="Pick one and we’ll pick the songs." colour="#a21caf"><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{MOODS.map(([name], i) => <button key={name} aria-pressed={m === i} onClick={() => { setM(i); setN(n + 1); }} className={`rounded-2xl p-4 text-lg font-bold ${m === i ? "bg-white text-[#2e1065]" : "bg-black/40 hover:bg-black/60"}`}>{name}</button>)}</div>{!!list.length && <Player list={list} n={n} />}</Box>;
}
export function StarArtist() {
  const names = ["Adele", "YUNGBLUD", "Ed Sheeran", "Billie Eilish", "Queen", "Oasis", "Taylor Swift", "Dua Lipa", "Bruno Mars", "Arctic Monkeys", "Harry Styles", "Coldplay", "Olivia Rodrigo", "The Weeknd", "Michael Jackson", "Linkin Park"], [who, setWho] = useState(ofDay(names)), [play, setPlay] = useState(false), list = by(who);
  return <Box title={`${who === ofDay(names) ? "Star of the day" : "Another star"}: ${who}`} about="A well-known artist every day, for a bit of inspiration." colour="#a16207">{play ? <Player key={who} list={list} /> : <Listen h={list[0]} onPlay={() => setPlay(true)} />}<button className={`${soft} flex items-center gap-2`} onClick={() => { setPlay(false); setWho(shuffle(names.filter((x) => x !== who))[0]); }}><Shuffle size={18} />Someone else</button></Box>;
}
export function Warp() {
  const [h, setH] = useState<Hit | null>(null);
  return <Box title="Warp to a random star" about="Somewhere out there is your next favourite song." colour="#4338ca">{h && <Player list={[h]} />}<button className={big} onClick={() => setH(shuffle(HITS.filter((x) => x !== h))[0])}>{h ? "Warp again" : "Warp"}</button></Box>;
}
export function CityTour() {
  const [i, setI] = useState(today() % CITIES.length), [play, setPlay] = useState(false), c = CITIES[i], go = (d: number) => { setPlay(false); setI((i + d + CITIES.length) % CITIES.length); };
  return <Box title={c.name} about="Music city tour" colour={c.colour}><p className="max-w-2xl text-xl leading-relaxed">{c.words}</p>{c.video && (play ? <Player key={c.video} list={[hit(c.video)]} /> : <Listen h={hit(c.video)} onPlay={() => setPlay(true)} />)}<div className="flex flex-wrap items-center gap-3"><button className={soft} onClick={() => go(-1)}>Back</button><button className={big} onClick={() => go(1)}>Next city</button><span>{i + 1} of {CITIES.length}</span></div></Box>;
}
