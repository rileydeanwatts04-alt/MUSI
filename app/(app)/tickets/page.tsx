"use client";
import Bones from "@/components/Bones";
import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { db } from "@/lib/supabase";

type Row = { id: string; code: string; used_at: string | null; gigs: { title: string; venue: string; town: string; starts_at: string } };
export default function Tickets() {
  const [rows, setRows] = useState<(Row & { qr: string })[]>([]), [note, setNote] = useState("Loading…");
  useEffect(() => { (async () => {
    const user = (await db?.auth.getUser())?.data.user;
    if (!db || !user) return setNote("Sign in to see your tickets.");
    const { data, error } = await db.from("tickets").select("id,code,used_at,gigs(title,venue,town,starts_at)").eq("holder", user.id);
    const list = await Promise.all(((data as unknown as Row[]) ?? []).map(async (r) => ({ ...r, qr: await QRCode.toDataURL(r.code, { width: 260, margin: 2 }) })));
    setRows(list); setNote(error ? error.message : list.length ? "" : "No tickets yet.");
  })(); }, []);
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">My Tickets</h1><Link href="/scan" className="chip">Scan tickets (organisers)</Link></div>{note === "No tickets yet." ? <div className="glass space-y-4 p-8 text-center"><img src="/mascot/cheer.svg" alt="" className="mascot mx-auto h-28" /><p className="text-lg font-semibold">No tickets yet</p><p className="text-slate-300">Get one for a gig and it’ll be here, ready to scan at the door.</p><Link href="/gigs" className="mx-auto block w-fit rounded-full bg-purple px-7 py-3 font-semibold">Find a gig</Link></div> : <Bones note={note} rows={1} tall />}
      {rows.map((t) => <article key={t.id} className="glass space-y-1 p-4 text-center"><h2 className="text-xl font-bold">{t.gigs.title}</h2><p>{t.gigs.venue}, {t.gigs.town}</p><p>{new Date(t.gigs.starts_at).toLocaleString([], { weekday: "short", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}</p>
        <img src={t.qr} alt="Ticket QR code" className={`mx-auto rounded-xl ${t.used_at ? "opacity-20" : ""}`} /><p className="font-semibold text-purple">{t.used_at ? "Used" : "Show this at the door"}</p><p className="text-xs text-slate-400">Ref {t.code.slice(0, 8).toUpperCase()}</p></article>)}
    </main>
  );
}
