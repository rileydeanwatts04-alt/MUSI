"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Card from "./Card";
import { db } from "@/lib/supabase";
import { FIELDS, type Pick } from "@/lib/spotify";
export default function OnProfile({ who, name, mine }: { who: string; name: string; mine: boolean }) {
  const [list, setList] = useState<Pick[]>([]), [all, setAll] = useState(false);
  useEffect(() => { let on = true; setList([]); db!.from("spotify_picks").select(FIELDS).eq("member", who).order("mine", { ascending: false }).order("created_at", { ascending: false }).then(({ data }) => { if (on) setList((data ?? []) as Pick[]); }); return () => { on = false; }; }, [who]);
  if (!list.length && !mine) return null;
  const own = list.filter((x) => x.mine), rest = list.filter((x) => !x.mine), head = "text-lg font-semibold";
  return <section className="space-y-3">
    {!!own.length && <><h2 className={head}>{mine ? "Your music on Spotify" : `${name}’s music on Spotify`}</h2><ul>{own.map((p) => <Card key={p.id} p={p} />)}</ul></>}
    <div className="flex items-center gap-3"><h2 className={`${head} mr-auto`}>{mine ? "What you’re listening to" : `What ${name} listens to`}</h2>{mine && <Link href="/spotify" className="chip !px-4 !py-2">{list.length ? "Change" : "Add from Spotify"}</Link>}</div>
    {rest.length ? <ul className="grid gap-3 sm:grid-cols-2">{rest.slice(0, all ? 60 : 4).map((p) => <Card key={p.id} p={p} />)}</ul> : <p className="text-slate-400">{mine ? "Add artists and songs you love from Spotify and they’ll show here." : "Nothing added yet."}</p>}
    {rest.length > 4 && !all && <button className="chip mx-auto !px-5 !py-2" onClick={() => setAll(true)}>Show all {rest.length}</button>}</section>;
}
