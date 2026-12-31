"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";

type Row = Record<string, unknown>;
// Table, columns to show, and the column to sort by. Photos and ticket codes are left out on purpose.
const TABLES: Record<string, [string, string, string]> = {
  Accounts: ["", "", ""], Profiles: ["profiles", "name,role,tags,badges,bio,pronouns,location,created_at", "created_at"], Posts: ["posts", "kind,body,removed,created_at,author", "created_at"], Comments: ["comments", "body,created_at,post,author", "created_at"],
  Follows: ["follows", "follower,followed,created_at", "created_at"], Gigs: ["gigs", "title,artist,venue,town,starts_at,price,status", "starts_at"], Tickets: ["tickets", "gig,holder,used_at,created_at", "created_at"],
  Ideas: ["ideas", "title,details,status,created_at", "created_at"], Reports: ["reports", "reason,done,post,author", "id"], Support: ["support_requests", "email,subject,message,status,created_at", "created_at"], Collabs: ["collabs", "title,genre,bpm,music_key,privacy,status,progress,created_at", "created_at"], Lives: ["lives", "title,host,hearts,created_at,ended_at", "created_at"],
  Presets: ["presets", "name,genre,bpm,music_key,created_at", "created_at"], Moderation: ["moderation_log", "kind,reason,until,created_at,actor,target", "created_at"], Groups: ["groups", "name,topic,kind,created_at", "created_at"], "Sent email": ["sent_emails", "recipient,subject,created_at", "created_at"], Settings: ["app_config", "key,value", "key"],
};
const PAGE = 50;
const show = (v: unknown) => v === null || v === "" ? "–" : typeof v === "boolean" ? (v ? "Yes" : "No") : Array.isArray(v) ? v.join(", ") || "–" : /^\d{4}-\d\d-\d\dT/.test(String(v)) ? new Date(String(v)).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : String(v);

export default function Database({ founder }: { founder: boolean }) {
  const names = Object.keys(TABLES).filter((n) => founder || n !== "Accounts");
  const [tab, setTab] = useState(names[0]), [rows, setRows] = useState<Row[]>([]), [total, setTotal] = useState(0), [page, setPage] = useState(0), [q, setQ] = useState(""), [note, setNote] = useState("");
  const fetchRows = useCallback(async (name: string, from: number, to: number): Promise<[Row[], number]> => {
    if (name === "Accounts") { const { data, error } = await db!.rpc("list_accounts"); if (error) throw new Error(error.message); return [(data as Row[]).slice(from, to + 1).map(({ id: _id, ...r }) => r), data.length]; }
    const [table, columns, sort] = TABLES[name], { data, error, count } = await db!.from(table).select(columns, { count: "exact" }).order(sort, { ascending: false }).range(from, to);
    if (error) throw new Error(error.message); return [data as unknown as Row[], count ?? 0];
  }, []);
  useEffect(() => {
    let live = true; setNote("Loading…"); setRows([]);
    fetchRows(tab, page * PAGE, page * PAGE + PAGE - 1).then(([r, n]) => { if (live) { setRows(r); setTotal(n); setNote(""); } }).catch((e) => live && setNote(e.message));
    return () => { live = false; };
  }, [tab, page, fetchRows]);
  const backup = async () => {
    setNote("Preparing your backup…");
    try {
      const all: Record<string, Row[]> = {};
      for (const n of names) { all[n] = []; for (let i = 0; ; i += 500) { const [r, count] = await fetchRows(n, i, i + 499); all[n].push(...r); if (!r.length || all[n].length >= count) break; } }
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(all, null, 1)], { type: "application/json" })); a.download = `musi-database-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
      setNote("Backup downloaded. It holds personal details, so keep it somewhere private.");
    } catch (e) { setNote((e as Error).message); }
  };
  const found = rows.filter((r) => !q || Object.values(r).some((v) => show(v).toLowerCase().includes(q.toLowerCase()))), columns = rows[0] ? Object.keys(rows[0]) : [];
  return (
    <section className="glass space-y-3 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Database</h2>{founder && <button className="chip" onClick={backup}>Download a backup</button>}</div>
      <div className="flex flex-wrap gap-2">{names.map((n) => <button key={n} aria-pressed={tab === n} onClick={() => { setTab(n); setPage(0); setQ(""); }} className={`chip ${tab === n ? "!bg-purple" : ""}`}>{n}</button>)}</div>
      <input aria-label="Search this page" placeholder="Search this page" value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-xl bg-line px-4 py-2" />
      <p aria-live="polite" className="text-purple empty:hidden">{note}</p>
      {!!columns.length && <div className="max-h-[480px] overflow-auto rounded-2xl border border-white/10"><table className="w-full text-left text-[13px]"><thead className="sticky top-0 bg-[#211b2e]"><tr>{columns.map((c) => <th key={c} className="whitespace-nowrap px-3 py-2 font-semibold capitalize">{c.replace(/_/g, " ")}</th>)}</tr></thead>
        <tbody>{found.map((r, i) => <tr key={i} className="border-t border-white/5 align-top">{columns.map((c) => <td key={c} className="max-w-[260px] truncate px-3 py-2" title={show(r[c])}>{show(r[c])}</td>)}</tr>)}</tbody></table></div>}
      {!rows.length && !note && <p className="text-slate-400">Nothing stored here yet.</p>}
      <div className="flex items-center gap-3 text-slate-400"><span className="mr-auto">{total} {total === 1 ? "record" : "records"}</span>{total > PAGE && <><button className="chip disabled:opacity-40" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button><button className="chip disabled:opacity-40" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Next</button></>}</div>
    </section>
  );
}
