"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Count, Tiles, TOOLS, useWaiting } from "@/components/AdminTools";
import MerchLink from "@/components/merch/Link";
import { roleOf, useAuth } from "@/lib/auth";
import Stats from "@/components/Stats";
import { VerifyDesk } from "@/components/Verify";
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

// One tool at a time. Computers get a list down the side, phones get big buttons and a way back.
function Tools({ founder }: { founder: boolean }) {
  const q = useSearchParams().get("tool") ?? "", picked = TOOLS.some((t) => t[0] === q) ? q : "", at = picked || "inbox", n = useWaiting(true), seen = useRef(new Set<string>()); seen.current.add(at);
  useEffect(() => { document.getElementById("content")?.scrollTo(0, 0); }, [at]);
  const body: Record<string, React.ReactNode> = { stats: <Stats />, inbox: <Inbox />, reports: <SafetyAdmin />, members: <><VerifyDesk /><LiveAdmin founder={founder} /></>, groups: <StaffPanel />, gigs: <SiteAdmin />, ideas: <IdeasAdmin />, vision: <Switch />, account: <MusiAccount />, money: <><AdminPremium founder={founder} /><MerchLink /></>, app: <>{founder && <PublishUpdate />}<Database founder={founder} /><BugLog /></> };
  return <main className="mx-auto w-full max-w-[1400px] p-4 md:p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className={`text-3xl font-bold ${picked ? "max-lg:hidden" : ""}`}>Admin panel</h1>{picked && <Link href="/admin" className="chip !px-5 !py-2.5 lg:hidden"><ArrowLeft size={18} />All tools</Link>}<span className="chip">{founder ? "Founder" : "Admin"}</span></div>
    {!picked && <div className="lg:hidden"><Tiles n={n} /></div>}
    <div className="lg:flex lg:items-start lg:gap-6"><nav aria-label="Admin tools" className="glass sticky top-4 hidden w-60 shrink-0 space-y-1 p-2 lg:block">{TOOLS.map(([k, name, , Icon]) => <Link key={k} href={`/admin?tool=${k}`} aria-current={at === k ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${at === k ? "bg-purple font-semibold text-white" : "hover:bg-line"}`}><Icon size={19} className="shrink-0" /><span className="min-w-0 flex-1">{name}</span><Count n={n[k]} /></Link>)}</nav>
      <div className={`min-w-0 flex-1 ${picked ? "" : "max-lg:hidden"}`}>{TOOLS.filter(([k]) => seen.current.has(k)).map(([k]) => <div key={k} hidden={at !== k} className="space-y-4">{body[k]}</div>)}</div></div></main>;
}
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
  if (db) return <Suspense><Tools founder={role === "Founder"} /></Suspense>;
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
