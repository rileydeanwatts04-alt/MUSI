"use client";
import { useState } from "react";
import { FOUNDER, useAuth } from "@/lib/auth";
import { useStudio } from "@/lib/store";

export default function Moderation() {
  const s = useStudio(), { accounts, banned, ban } = useAuth();
  const [email, setEmail] = useState(""), [notice, setNotice] = useState(s.announcement);
  const open = s.reports.filter((r) => !r.done);
  const close = (id: string) => s.set({ reports: s.reports.map((r) => (r.id === id ? { ...r, done: true } : r)) });
  const users = Array.from(new Set([...Object.keys(accounts), ...Object.keys(banned)])).filter((x) => x !== FOUNDER && x.includes(email.toLowerCase()));
  const input = "min-w-0 flex-1 rounded-lg bg-line px-3 py-2";
  return (
    <>
      <p className="text-slate-400">{Object.keys(accounts).length} accounts · {s.posts.length} posts · {open.length} open reports · {Object.keys(banned).length} banned or suspended</p>
      <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Reports</h2>
        {!open.length && <p className="text-slate-400">No open reports.</p>}
        {open.map((r) => <div key={r.id} className="border-t border-line pt-2"><p><b>{r.who}</b>: “{r.text}”</p><p className="text-sm text-red-300">{r.reason}</p>
          <div className="flex gap-2"><button className="chip !bg-red-700" onClick={() => { s.set({ hidden: [...s.hidden, r.postId] }); close(r.id); }}>Remove post</button><button className="chip" onClick={() => close(r.id)}>Dismiss</button></div></div>)}
      </section>
      <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Ban and suspend</h2>
        <div className="flex flex-wrap gap-2"><input aria-label="Search or enter email" placeholder="Search or enter an email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          <button className="chip" onClick={() => { if (email.includes("@")) ban(email, 7); }}>Suspend 7 days</button><button className="chip !bg-red-700" onClick={() => { if (email.includes("@")) ban(email, 0); }}>Ban</button></div>
        {users.map((u) => <div key={u} className="flex flex-wrap items-center gap-2"><span className="mr-auto truncate">{u}{u in banned && (banned[u] ? ` · suspended until ${new Date(banned[u]).toLocaleDateString()}` : " · banned")}</span>
          {u in banned ? <button className="chip" onClick={() => ban(u, null)}>Lift</button> : <><button className="chip" onClick={() => ban(u, 7)}>Suspend</button><button className="chip !bg-red-700" onClick={() => ban(u, 0)}>Ban</button></>}</div>)}
      </section>
      <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Announcement</h2>
        <div className="flex gap-2"><input aria-label="Announcement" value={notice} onChange={(e) => setNotice(e.target.value)} className={input} /><button className="chip !bg-purple" onClick={() => s.set({ announcement: notice.trim() })}>Publish</button></div>
      </section>
    </>
  );
}
