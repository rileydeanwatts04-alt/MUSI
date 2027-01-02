"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import WatchPhone from "./WatchPhone";
import { useSmall } from "@/lib/livephone";
import Report from "@/components/Report";
import Side from "./Side";
import { gives, rpc, watching, type Safety, type Said, type Tick } from "@/lib/live";
import { db } from "@/lib/supabase";

export default function Watch({ id }: { id: string }) {
  const small = useSmall(), last = useRef<MediaStream | null>(null), video = useRef<HTMLVideoElement>(null), [tick, setTick] = useState<Tick | null>(null), [chat, setChat] = useState<Said[]>([]), [state, setState] = useState("Joining…"), [over, setOver] = useState(false), [muted, setMuted] = useState(false), [who, setWho] = useState(""), [admin, setAdmin] = useState(false), [flag, setFlag] = useState(false), [asked, setAsked] = useState(() => { try { return matchMedia("(max-width: 767px)").matches && sessionStorage.getItem("musi-live-ok") === "1"; } catch { return false; } }), [safe, setSafe] = useState<Safety | null>(null), [me, setMe] = useState(""), [busk, setBusk] = useState<{ place: string; tip: string } | null>(null);
  useEffect(() => { if (asked) rpc<{ place: string; tip: string } | null>("busk_get", { l: id }).then(setBusk).catch(() => {}); }, [asked, id]);
  useEffect(() => { rpc<Safety>("live_safety", {}).then(setSafe).catch(() => {}); }, []);
  const act = (name: string, args: Record<string, unknown>) => rpc(name, args).catch((e) => setState((e as Error).message));
  useEffect(() => {
    if (!asked) return; let stop = false, t = 0, after = new Date(Date.now() - 300000).toISOString(), wait = 1500, room: ReturnType<typeof watching> | null = null, misses = 0;
    const show = (s: MediaStream) => { last.current = s; const v = video.current; if (!v) return; v.srcObject = s; v.play().catch((e) => { if ((e as Error).name !== "NotAllowedError") return; v.muted = true; setMuted(true); v.play().catch(() => {}); }); };
    const finish = (m: string) => { setOver(true); setState(m); room?.close(); };
    const step = async () => {
      try {
        const x = await rpc<Tick>("live_tick", { l: id, after }); if (stop) return; misses = 0;
        if (x.ended) return finish("This live has ended. Thanks for watching!"); if (x.removed) return finish("You’re no longer in this live.");
        setTick(x); if (x.messages.length) { after = x.messages[x.messages.length - 1].at; setChat((c) => [...c, ...x.messages.filter((m) => !c.some((y) => y.id === m.id))].slice(-200)); } if (x.gone.length) setChat((c) => c.filter((m) => !x.gone.includes(m.id)));
        wait = x.count > 20 ? 2500 : 1500; await room!.handle(x);
      } catch { if (++misses > 3 && !stop) setState("Connection problem. Trying again…"); }
      if (!stop) t = window.setTimeout(step, wait);
    };
    (async () => {
      try {
        await rpc("join_live", { l: id, gives: gives() }); const { data } = await db!.from("lives").select("host,title,profiles!lives_host_fkey(name)").eq("id", id).single(); if (stop || !data) return; setWho((data.profiles as unknown as { name: string } | null)?.name ?? "");
        const me = (await db!.auth.getSession()).data.session?.user.id; setMe(me ?? ""); db!.from("profiles").select("role").eq("id", me ?? "").maybeSingle().then(({ data: p }) => setAdmin(["admin", "founder"].includes(p?.role)));
        room = watching(id, show, (s) => { if (!stop) setState(s); }); step();
      } catch (e) { if (!stop) { setOver(true); setState((e as Error).message); } }
    })();
    return () => { stop = true; clearTimeout(t); room?.close(); };
  }, [id, asked]);
  // Turning the phone round can swap the layout, so the video moves to the new one.
  useEffect(() => { const v = video.current; if (v && last.current && v.srcObject !== last.current) { v.srcObject = last.current; v.play().catch(() => {}); } }, [small]);
  const watch = () => { try { sessionStorage.setItem("musi-live-ok", "1"); } catch {} setAsked(true); };
  if (!asked) return <main className="mx-auto max-w-md p-6"><div className="glass space-y-4 p-6 text-center"><img src="/mascot/sing.svg" alt="" className="mx-auto h-32" /><h1 className="text-2xl font-bold">Join this live?</h1><p className="text-slate-300">The host will see your name. In a busy live, people watching pass the video on to each other, so it can use more data than normal. {safe?.relay ? "Your internet address is hidden." : "Someone technical could see your internet address."} Don’t share your address, number or school in the chat.{small && " This goes for every live you swipe to. Musi won’t ask again until you next open it."}</p><div className="flex justify-center gap-2"><button className="rounded-lg bg-purple px-7 py-3 font-semibold" onClick={watch}>Watch</button><Link href="/live" className="chip !px-5">Back</Link></div></div></main>;
  if (small) return <WatchPhone id={id} video={video} tick={tick} chat={chat} state={state} over={over} muted={muted} who={who} admin={admin} me={me} busk={busk} act={act} sound={() => { if (video.current) video.current.muted = false; setMuted(false); }} gone={(m) => setChat((c) => c.filter((x) => x.id !== m))} />;
  return (
    <main className="mx-auto grid max-w-6xl gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-4"><div className="relative aspect-video overflow-hidden rounded-3xl bg-black"><video ref={video} autoPlay playsInline muted={muted || (!!tick?.held && !admin)} className={`h-full w-full object-contain ${tick?.held && !admin ? "invisible" : ""}`} />{tick?.held && !over && <p role="alert" className={`absolute inset-x-0 bottom-0 z-10 p-5 text-center text-lg ${admin ? "bg-red-900/90" : "top-0 grid place-items-center bg-black"}`}>{admin ? "On hold after three reports. Only admins can see it. Decide below." : "This live is on hold while the Musi team checks it."}</p>}
        {!over && <div className="absolute left-4 top-4 flex gap-2"><b className="rounded-lg bg-red-600 px-3 py-1">LIVE</b><span className="flex items-center gap-1 rounded-lg bg-black/60 px-3 py-1"><Eye size={15} />{tick?.count ?? 1}</span></div>}
        {state && <p role="status" className="absolute inset-0 grid place-items-center bg-black/70 p-8 text-center text-lg">{state}</p>}{muted && !over && <button className="chip absolute bottom-4 left-1/2 -translate-x-1/2 !bg-white !text-black" onClick={() => { video.current!.muted = false; setMuted(false); }}>Turn sound on</button>}</div>
        <div className="flex flex-wrap items-center gap-3"><div className="mr-auto min-w-0"><h1 className="break-words text-2xl font-bold">{tick?.title}</h1>{tick && <Link href={`/user?id=${tick.host}`} target="_blank" className="text-purple">{who}</Link>}{busk && <p className="text-slate-300">Busking at {busk.place}</p>}</div>{busk?.tip && !over && <a className="chip !bg-emerald-700 !px-5" href={busk.tip} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (!confirm(`This opens ${new URL(busk.tip).hostname} to send ${who || "them"} a tip. It’s between you two, and Musi can’t refund it.`)) e.preventDefault(); }}>Send a tip</a>}<Link href="/live" className="chip !px-5">{over ? "See who else is live" : "Leave"}</Link><button className="text-slate-400 underline" onClick={() => setFlag(true)}>Report</button></div>{admin && !over && <div className="glass flex flex-wrap items-center gap-2 p-4"><b className="mr-auto">Admin</b>{tick?.held && <button className="chip !bg-emerald-700 !px-4" onClick={() => act("live_clear", { l: id })}>It’s fine, carry on</button>}<button className="chip !bg-red-600 !px-4" onClick={() => confirm("End this live for everyone?") && act("live_stop", { l: id, days: 0 })}>End live</button><button className="chip !bg-red-600 !px-4" onClick={() => confirm(`End this live and stop ${who} going live for a week?`) && act("live_stop", { l: id, days: 7 })}>End and stop them for a week</button></div>}</section>
      {flag && <Report item={{ kind: "live", id, name: "this live" }} onClose={() => setFlag(false)} />}
      {!over && <Side live={id} me={me} off={tick?.chat === false} list={chat} hearts={tick?.hearts ?? 0} onGone={(m) => setChat((c) => c.filter((x) => x.id !== m))} onRemove={admin ? (w, n) => confirm(`Remove ${n} from this live?`) && act("live_remove", { l: id, who: w }) : undefined} />}
    </main>
  );
}
