"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import Avatar from "./Avatar";
import { db } from "@/lib/supabase";
export type Person = { id: string; name: string; avatar: string };
// People whose name matches, without anyone you've blocked or who has blocked you.
export function usePeople(q: string) {
  const [found, setFound] = useState<Person[] | null>(null);
  useEffect(() => { if (!q.trim()) return setFound(null); let on = true; const t = setTimeout(() => db!.rpc("find_people", { q: q.trim() }).then(({ data }) => { if (on) setFound((data ?? []) as Person[]); }), 250); return () => { on = false; clearTimeout(t); }; }, [q]);
  return found;
}
export const Rows = ({ list, onPick }: { list: Person[]; onPick: (p: Person) => void }) => <ul className="max-h-60 overflow-y-auto rounded-2xl bg-line p-1">{list.map((p) => <li key={p.id}><button type="button" className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white/10" onClick={() => onPick(p)}><Avatar src={p.avatar || undefined} name={p.name} className="h-9 w-9" /><span className="truncate">{p.name}</span></button></li>)}{!list.length && <li className="p-3 text-slate-400">Nobody found.</li>}</ul>;
export default function People({ label, hint, max, list, set }: { label: string; hint: string; max: number; list: Person[]; set: (l: Person[]) => void }) {
  const [q, setQ] = useState(""), found = usePeople(q)?.filter((p) => !list.some((x) => x.id === p.id));
  return <fieldset className="mb-3 space-y-2 rounded-2xl bg-black/20 p-3"><legend className="sr-only">{label}</legend><p><b>{label}</b><span className="block text-sm text-slate-400">{hint}</span></p>
    {!!list.length && <div className="flex flex-wrap gap-2">{list.map((p) => <span key={p.id} className="flex items-center gap-1.5 rounded-full bg-purple/40 py-1 pl-3 pr-1.5">{p.name}<button type="button" aria-label={`Remove ${p.name}`} className="p-1" onClick={() => set(list.filter((x) => x.id !== p.id))}><X size={14} /></button></span>)}</div>}
    {list.length < max ? <input aria-label={`${label}: search by name`} placeholder="Search by name" value={q} maxLength={40} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (found?.[0]) { set([...list, found[0]]); setQ(""); } } }} className="w-full rounded-xl bg-line px-4 py-2" /> : <p className="text-sm text-slate-400">That’s the most you can add.</p>}
    {found && <Rows list={found} onPick={(p) => { set([...list, p]); setQ(""); }} />}</fieldset>;
}
