"use client";
import { useCallback, useEffect, useState } from "react";
import { PATCHES } from "@/lib/patches";
import { newer, install } from "@/lib/version";

export default function Update() {
  const [state, setState] = useState("checking"), [next, setNext] = useState("");
  const check = useCallback(async () => { setState("checking"); const v = await newer(); setNext(v ? v.version : ""); setState(v === null ? "offline" : v ? "ready" : "latest"); }, []);
  useEffect(() => { check(); }, [check]);
  return (
    <main className="mx-auto max-w-lg space-y-4 p-6 text-center">
      <img src={`/mascot/${state === "latest" ? "yay" : state === "ready" ? "cheer" : "think"}.svg`} alt="" className="mascot mx-auto h-36" />
      <h1 className="text-3xl font-bold">{{ checking: "Checking for updates…", offline: "You’re offline", ready: `Musi ${next} is ready`, latest: "Musi is up to date" }[state]}</h1>
      <p className="text-slate-300">You’re using version {PATCHES[0].version}.</p>
      {state === "ready" ? <button onClick={install} className="rounded-full bg-purple px-8 py-3 text-base font-semibold">Update now</button> : <button disabled={state === "checking"} onClick={check} className="chip mx-auto !px-6 !py-2">Check again</button>}
      <section className="glass p-4 text-left"><h2 className="mb-2 font-semibold">What’s in {PATCHES[0].version}</h2><ul className="list-disc space-y-1 pl-5 text-slate-300">{PATCHES[0].changes.map((c) => <li key={c}>{c}</li>)}</ul></section>
    </main>
  );
}
