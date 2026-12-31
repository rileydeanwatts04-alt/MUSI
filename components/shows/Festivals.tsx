"use client";
import { useState } from "react";
import { GENRES } from "@/lib/genres";
import { field, useCall } from "@/lib/explore";
import { AddGig, around, Grid, type Gig } from "./Bits";
export default function Festivals() {
  const [town, setTown] = useState(""), [text, setText] = useState(""), [genre, setGenre] = useState(""), [from, setFrom] = useState(""), [to, setTo] = useState(""), at = (d: string, n = 0) => { const x = new Date(`${d}T00:00`); x.setDate(x.getDate() + n); return x.toISOString(); };
  const { data, note } = useCall<Gig[]>("gig_find", { j: { type: "Festivals", genre, ...(town ? { towns: around(town, 60) } : {}), ...(from ? { from: at(from) } : {}), ...(to ? { to: at(to, 1) } : {}) } });
  return <div className="space-y-5"><p className="text-slate-300">Find a festival by where it is, what’s playing and when.</p><form className="glass grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => { e.preventDefault(); setTown(text.trim()); }}><label className="font-semibold">Near<input className={field} maxLength={60} placeholder="Any town" value={text} onChange={(e) => setText(e.target.value)} onBlur={() => setTown(text.trim())} /></label><label className="font-semibold">Genre<select className={field} value={genre} onChange={(e) => setGenre(e.target.value)}><option value="">Any</option>{GENRES.map((g) => <option key={g}>{g}</option>)}</select></label><label className="font-semibold">From<input type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} /></label><label className="font-semibold">Until<input type="date" className={field} value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label></form><p role="status" className="empty:hidden">{note}</p>{data && (data.length ? <Grid list={data} /> : <AddGig words="No festivals listed for that yet. List one and pick Festivals as the type." />)}</div>;
}
