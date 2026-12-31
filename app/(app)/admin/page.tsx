"use client";
import { useState } from "react";
import Link from "next/link";
import { roleOf, useAuth } from "@/lib/auth";
import Moderation from "@/components/Moderation";
import { db } from "@/lib/supabase";
import LiveAdmin from "@/components/LiveAdmin";
import SiteAdmin from "@/components/SiteAdmin";
import IdeasAdmin from "@/components/IdeasAdmin";
import PublishUpdate from "@/components/PublishUpdate";
import Database from "@/components/Database";
import MusiAccount from "@/components/MusiAccount";
import { Badge } from "@/components/Badges";
import AdminPremium from "@/components/premium/AdminPremium";
import StaffPanel from "@/components/groups/StaffPanel";
import Inbox from "@/components/Inbox";
import SafetyAdmin from "@/components/SafetyAdmin";
import Switch from "@/components/vision/Switch";
import BugLog from "@/components/BugLog";
import { BADGES, label } from "@/lib/badges";
import { useStudio } from "@/lib/store";

const people = ["rileywatts", "kaveemusic", "Jordan Lee", "Maya Solis", "Kai Nakamura"];

export default function Admin() {
  const { badges, me, set } = useStudio();
  const { user, admins, accounts, toggleAdmin } = useAuth();
  const [who, setWho] = useState("me"), [other, setOther] = useState(""), [email, setEmail] = useState("");
  const role = roleOf(user, admins);
  if (role !== "Founder" && role !== "Admin") return (
    <div className="glass mx-auto mt-16 max-w-sm space-y-3 p-6 text-center"><h1 className="text-2xl font-bold">Admins only</h1><Link href="/login" className="block rounded-lg bg-purple py-2 font-semibold">Sign in</Link></div>
  );
  const names = Array.from(new Set(["me", ...people, ...Object.keys(badges), who]));
  const mine = badges[who] ?? [];
  if (db) return (
    <main className="mx-auto max-w-4xl space-y-4 p-6"><div className="flex justify-between"><h1 className="text-3xl font-bold">Admin panel</h1><span className="chip">{role}</span></div>
      <StaffPanel /><Switch /><Inbox /><MusiAccount /><AdminPremium founder={role === "Founder"} /><SafetyAdmin /><LiveAdmin founder={role === "Founder"} />{role === "Founder" && <PublishUpdate />}<IdeasAdmin /><SiteAdmin /><Database founder={role === "Founder"} /><BugLog /></main>
  );
  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6">
      <div className="flex justify-between"><h1 className="text-3xl font-bold">Admin panel</h1><span className="chip">{role}</span></div>
      {role === "Founder" && <section className="glass space-y-2 p-4"><h2 className="text-lg font-semibold">Admins</h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = email.trim().toLowerCase(); if (v && !admins.includes(v)) toggleAdmin(v); setEmail(""); }}>
          <input type="email" required aria-label="Make admin" placeholder="Email to make admin" value={email} onChange={(e) => setEmail(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-line px-3 py-2" /><button className="chip !bg-purple">Make admin</button></form>
        {Array.from(new Set([...admins, ...Object.keys(accounts)])).map((x) => <div key={x} className="flex justify-between gap-2"><span className="truncate">{x} · {roleOf(x, admins)}</span><button className="chip" onClick={() => toggleAdmin(x)}>{admins.includes(x) ? "Remove admin" : "Make admin"}</button></div>)}
      </section>}
      <Moderation />
      <h2 className="text-lg font-semibold">Give badges</h2>
      <div className="glass flex flex-wrap gap-3 p-4">
        <label>Give to <select value={who} onChange={(e) => setWho(e.target.value)} className="rounded-lg bg-line px-3 py-2">{names.map((n) => <option key={n} value={n}>{n === "me" ? `${me.name} (you)` : n}</option>)}</select></label>
        <form onSubmit={(e) => { e.preventDefault(); if (other.trim()) { setWho(other.trim()); setOther(""); } }} className="flex gap-2"><input aria-label="Another username" placeholder="Another username" value={other} onChange={(e) => setOther(e.target.value)} className="rounded-lg bg-line px-3 py-2" /><button className="chip">Choose</button></form>
      </div>
      <p className="text-slate-400">Tap a badge to give it or take it away. Badges are saved on this device only.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{BADGES.map((b) => { const has = mine.includes(b); return (
        <button key={b} aria-pressed={has} onClick={() => set({ badges: { ...badges, [who]: has ? mine.filter((x) => x !== b) : [...mine, b] } })} className={`glass flex flex-col items-center gap-2 p-3 ${has ? "!border-purple ring-2 ring-purple" : "opacity-60"}`}>
          <Badge id={b} size={56} />{label(b)}</button>); })}</div>
      <BugLog />
    </main>
  );
}
