"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import Report from "@/components/Report";
import Side from "./Side";
import { rpc, watching, type Said, type Tick } from "@/lib/live";
import { db } from "@/lib/supabase";

export default function Watch({ id }: { id: string }) {
  const video = useRef<HTMLVideoElement>(null), [tick, setTick] = useState<Tick | null>(null), [chat, setChat] = useState<Said[]>([]), [state, setState] = useState("Joining…"), [over, setOver] = useState(false), [muted, setMuted] = useState(false), [who, setWho] = useState(""), [admin, setAdmin] = useState(false), [flag, setFlag] = useState(false), [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!asked) return; let stop = false, t = 0, after = new Date(Date.now() - 300000).toISOString(), waiting = 0, room: ReturnType<typeof watching> | null = null, misses = 0, tries = 0;
    const show = (s: MediaStream) => { const v = video.current; if (!v) return; v.srcObject = s; v.play().catch(() => { v.muted = true; setMuted(true); v.play().catch(() => {}); }); };
    const finish = (m: string) => { setOver(true); setState(m); room?.close(); };
    const step = async () => {
      try {
        const x = await rpc<Tick>("live_tick", { l: id, after }); if (stop) return; misses = 0;
        if (x.ended) return finish("This live has ended. Thanks for watching!"); if (x.removed) return finish("You’re no longer in this live.");
        setTick(x); if (x.messages.length) { after = x.messages[x.messages.length - 1].at; setChat((c) => [...c, ...x.messages.filter((m) => !c.some((y) => y.id === m.id))].slice(-200)); }
        await room!.handle(x.signals);
        // Start again if the video hasn't arrived after about 15 seconds.
        if (room!.connected()) { waiting = 0; tries = 0; } else if (++waiting > 10) { waiting = 0; if (++tries > 3) setState("The video can’t get through on this network. Try another Wi-Fi or a phone hotspot. Chat still works."); await room!.hello(); }
      } catch { if (++misses > 3 && !stop) setState("Connection problem. Trying again…"); }
      if (!stop) t = window.setTimeout(step, 1500);
    };
    (async () => {
      try {
        await rpc("join_live", { l: id }); const { data } = await db!.from("lives").select("host,title,profiles!lives_host_fkey(name)").eq("id", id).single(); if (stop || !data) return; setWho((data.profiles as unknown as { name: string } | null)?.name ?? "");
        const me = (await db!.auth.getSession()).data.session?.user.id; db!.from("profiles").select("role").eq("id", me ?? "").maybeSingle().then(({ data: p }) => setAdmin(["admin", "founder"].includes(p?.role)));
        room = watching(id, data.host, show, (s) => { if (tries <= 3) setState(s === "connected" ? "" : s === "failed" || s === "disconnected" ? "Reconnecting…" : "Connecting to the video…"); else if (s === "connected") setState(""); }); await room.hello(); step();
      } catch (e) { if (!stop) { setOver(true); setState((e as Error).message); } }
    })();
    return () => { stop = true; clearTimeout(t); room?.close(); };
  }, [id, asked]);
  if (!asked) return <main className="mx-auto max-w-md p-6"><div className="glass space-y-4 p-6 text-center"><img src="/mascot/sing.svg" alt="" className="mx-auto h-32" /><h1 className="text-2xl font-bold">Join this live?</h1><p className="text-slate-300">The host will see your name. The video comes straight from them, so someone technical could see your internet address.</p><div className="flex justify-center gap-2"><button className="rounded-full bg-purple px-7 py-3 font-semibold" onClick={() => setAsked(true)}>Watch</button><Link href="/live" className="chip !px-5">Back</Link></div></div></main>;
  return (
    <main className="mx-auto grid max-w-6xl gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-4"><div className="relative aspect-video overflow-hidden rounded-3xl bg-black"><video ref={video} autoPlay playsInline className="h-full w-full object-contain" />
        {!over && <div className="absolute left-4 top-4 flex gap-2"><b className="rounded-full bg-red-600 px-3 py-1">LIVE</b><span className="flex items-center gap-1 rounded-full bg-black/60 px-3 py-1"><Eye size={15} />{tick?.viewers.length ?? 1}</span></div>}
        {state && <p role="status" className="absolute inset-0 grid place-items-center bg-black/70 p-8 text-center text-lg">{state}</p>}{muted && !over && <button className="chip absolute bottom-4 left-1/2 -translate-x-1/2 !bg-white !text-black" onClick={() => { video.current!.muted = false; setMuted(false); }}>Turn sound on</button>}</div>
        <div className="flex flex-wrap items-center gap-3"><div className="mr-auto min-w-0"><h1 className="break-words text-2xl font-bold">{tick?.title}</h1>{tick && <Link href={`/user?id=${tick.host}`} target="_blank" className="text-purple">{who}</Link>}</div><Link href="/live" className="chip !px-5">{over ? "See who else is live" : "Leave"}</Link><button className="text-slate-400 underline" onClick={() => setFlag(true)}>Report</button>{admin && !over && <button className="chip !bg-red-600" onClick={() => confirm("End this live for everyone?") && rpc("end_live", { l: id }).catch((e) => setState(e.message))}>End as admin</button>}</div></section>
      {flag && <Report item={{ kind: "live", id, name: "this live" }} onClose={() => setFlag(false)} />}
      {!over && <Side live={id} list={chat} hearts={tick?.hearts ?? 0} />}
    </main>
  );
}
