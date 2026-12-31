"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Updates from "@/components/Updates";
import { roleOf, useAuth } from "@/lib/auth";
import Mascot from "@/components/Mascot";
import Avatar from "@/components/Avatar";
import { useStudio } from "@/lib/store";
import { AudioLines, Bell, Crown, Folder, Home, Search, Settings, Sparkles, QrCode, Headphones, Ticket, User, Users, UsersRound } from "lucide-react";
const nav = [[AudioLines, "Studio", "/studio"], [Home, "Home", "/home"], [Folder, "Library", "/library"], [Users, "Collaborate", "/collaborate"], [UsersRound, "Community", "/community"], [User, "Profile", "/profile"], [Ticket, "Gigs", "/gigs"], [QrCode, "My Tickets", "/tickets"], [Headphones, "Support", "/support"], [Settings, "Settings", "/settings"], [Sparkles, "Patch notes", "/patch-notes"]] as const;
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const me = useStudio((s) => s.me);
  const announcement = useStudio((s) => s.announcement);
  const user = useAuth((s) => s.user), admins = useAuth((s) => s.admins);
  const accent = useStudio((s) => s.prefs.accent);
  const bg = useStudio((s) => s.prefs.bg);
  useEffect(() => { document.documentElement.style.setProperty("--accent", accent); }, [accent]);
  const [ready, setReady] = useState(false);
  const [used, setUsed] = useState({ text: "Saved on this device", pct: 0 });
  useEffect(() => { setReady(true); navigator.storage?.estimate().then(({ usage = 0, quota = 1 }) => setUsed({ text: `${(usage / 1e6).toFixed(1)} MB of ${(quota / 1e9).toFixed(1)} GB used`, pct: Math.max(1, (usage / quota) * 100) })); }, [path]);
  const pro = () => alert("Musi Pro isn’t available yet.");
  return (
    <div className="cosmos flex h-dvh overflow-hidden" style={ready && bg ? { background: bg } : undefined}>
      <aside className="flex w-[72px] shrink-0 flex-col gap-1 overflow-y-auto p-3 pt-9 lg:w-56">
        <Link href="/home" className="drag mb-2 flex justify-center"><img src="/wordmark.png" alt="Musi" className="w-14 lg:w-44" /></Link>
        {nav.map(([Icon, label, href]) => <Link key={label} href={href} className={`flex items-center justify-center gap-4 rounded-xl p-3 text-[15px] lg:justify-start ${path.startsWith(href) ? "border border-purple/60 bg-gradient-to-r from-purple/70 to-purple/20 text-white shadow-lg shadow-purple/30" : "text-slate-200 hover:bg-white/5"}`}><Icon size={20} /><span className="hidden lg:inline">{label}</span>{(label === "Studio" || label === "Collaborate") && <small className="ml-auto hidden rounded-full bg-purple/40 px-2 lg:inline">Soon</small>}</Link>)}
        <div className="glass mt-auto hidden p-3 lg:block"><b>Storage</b><p className="text-xs">{used.text}</p><progress max={100} value={used.pct} className="h-1.5 w-full accent-purple" /></div>
        <div className="glass hidden p-3 lg:block"><b>Go further with Musi Pro</b><p className="my-1 text-xs text-slate-300">Unlimited projects, advanced effects, and more.</p><button onClick={pro} className="chip w-full justify-center !bg-purple"><Crown size={15} />Upgrade to Pro</button></div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="drag flex items-center gap-4 px-3 pt-3">
          <Link href="/library" className="glass flex w-full max-w-xl items-center gap-3 px-4 py-2.5 text-slate-400"><Search size={18} />Search projects, sounds, people…</Link>
          <Bell size={20} aria-label="Notifications" className="ml-auto shrink-0" />
          <Link href="/profile" className="flex shrink-0 items-center gap-2">{ready && <><Avatar src={me.avatar} name={me.name || "You"} /><span className="hidden md:inline">{me.name || "You"}</span></>}</Link>
          <Link href="/login" className="chip shrink-0">{ready && user ? roleOf(user, admins) : "Sign in"}</Link>
          <button onClick={pro} className="chip shrink-0 !bg-purple !px-4 !py-2"><Crown size={16} />Upgrade</button>
        </header>
        {ready && announcement && <p role="status" className="glass mx-3 mt-2 px-4 py-2">📣 {announcement}</p>}
        <div className="min-h-0 flex-1 overflow-auto">{ready && children}<footer className="p-4 text-center text-xs text-slate-400">Musi – Made for Musicians · <a className="underline" href="https://www.tiktok.com/@musiformusicians" target="_blank" rel="noopener noreferrer">TikTok @musiformusicians</a> · musisupport@gmail.com</footer></div>
        <Updates />
        {ready && <Mascot />}
      </div>
    </div>
  );
}
