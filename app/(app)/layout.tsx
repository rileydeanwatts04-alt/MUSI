"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Calls from "@/components/Calls";
import Updates from "@/components/Updates";
import { roleOf, useAuth } from "@/lib/auth";
import Player from "@/components/spotify/Player";
import { useSpotify } from "@/lib/spotify";
import Back from "@/components/Back";
import Gift from "@/components/Gift";
import Mascot from "@/components/Mascot";
import Avatar from "@/components/Avatar";
import { db } from "@/lib/supabase";
import { iphone } from "@/lib/phone";
import Stories from "@/components/stories/Stories";
import { useAccess } from "@/lib/access";
import { usePremium } from "@/lib/premium";
import { lookOf } from "@/lib/looks";
import { useStudio } from "@/lib/store";
import { Shirt, BriefcaseBusiness, Gamepad2, UserPlus, HeartHandshake, MicVocal, Globe2, Accessibility, AudioLines, CalendarHeart, Compass, IdCard, Handshake, Store, MessagesSquare, Radio, Gem, Bell, Mail, Crown, Folder, Music2, Home, Search, Settings, Sparkles, QrCode, Headphones, Menu, Lightbulb, Ticket, User, Users, UsersRound } from "lucide-react";
const all = [[Home, "Home", "/home"], [UsersRound, "Community", "/community"], [Mail, "Messages", "/messages"], [MessagesSquare, "Groups", "/groups"], [Compass, "Discover", "/discover"], [Globe2, "musiVISION", "/vision"], [CalendarHeart, "Events", "/events"], [MicVocal, "SING", "/sing"], [Gamepad2, "Play", "/play"], [Radio, "Live", "/live"], [Ticket, "Gigs", "/gigs"], [QrCode, "My Tickets", "/tickets"], [Handshake, "Bookings", "/bookings"], [BriefcaseBusiness, "Jobs", "/jobs"], [Store, "Market", "/market"], [Shirt, "Merch", "/merch"], [IdCard, "Passport", "/passport"], [Folder, "Library", "/library"], [Music2, "Spotify", "/spotify"], [User, "Profile", "/profile"], [AudioLines, "Studio", "/studio"], [Users, "Collabs", "/collaborate"], [UserPlus, "Invite", "/invite"], [HeartHandshake, "Donate", "/donate"], [Crown, "musi+", "/premium"], [Gem, "ULTRA", "/ultra"], [Lightbulb, "Ideas", "/ideas"], [Accessibility, "Accessibility", "/accessibility"], [Settings, "Settings", "/settings"], [Headphones, "Support", "/support"], [Sparkles, "Patch notes", "/patch-notes"]] as const;
const quiet: string[] = ["Accessibility", "Ideas", "Settings", "Support", "Patch notes"];
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const me = useStudio((s) => s.me);
  const router = useRouter(), spotify = useSpotify((s) => !!s.now); // The mascot steps aside so it never covers the Spotify player, or the Send button in chats on a phone.
  const [announcement, setAnnouncement] = useState(""), [unread, setUnread] = useState(0), [dms, setDms] = useState(0), [menu, setMenu] = useState(false), [q, setQ] = useState("");
  const user = useAuth((s) => s.user), admins = useAuth((s) => s.admins);
  // Merch stays out of the menu for everyone until the shop opens. The founder gets to it from Admin.
  const [merch, setMerch] = useState(false), [apple, setApple] = useState(false), nav = all.filter(([, l]) => (merch || l !== "Merch") && !(apple && l === "Donate")); useEffect(() => setApple(iphone()), []); useEffect(() => { if (user && db) db.rpc("merch_get").then(({ data }) => setMerch(!!data?.open)); }, [user]);
  const helper = useAccess((s) => s.mascot);
  const accent = useStudio((s) => s.prefs.accent);
  const look = lookOf(useStudio((s) => s.prefs.bg)), bg = look.bg;
  useEffect(() => { document.documentElement.toggleAttribute("data-plain", !!look.plain); }, [look.plain]);
  useEffect(() => { document.documentElement.style.setProperty("--accent", accent); }, [accent]);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  useEffect(() => { setMenu(false); }, [path]);
  useEffect(() => {
    if (!db || !user) return;
    db.from("app_config").select("value").eq("key", "announcement").maybeSingle().then(({ data }) => setAnnouncement(data?.value ?? ""));
    const had = { n: -1, d: -1 };
    const check = () => { if (!document.hidden) db!.from("notifications").select("*", { count: "exact", head: true }).eq("read", false).then(({ count }) => { const n = count ?? 0; if (had.n >= 0 && n > had.n) dispatchEvent(new Event("musi-ding")); had.n = n; setUnread(n); }); };
    const clear = () => { had.n = 0; setUnread(0); };
    const mail = () => { if (!document.hidden) db!.rpc("dm_unread").then(({ data }) => { const n = Number(data) || 0; if (had.d >= 0 && n > had.d && !/messages/.test(location.pathname)) dispatchEvent(new Event("musi-ding")); had.d = n; setDms(n); }); };
    check(); mail(); const t = setInterval(check, 60000), m = setInterval(mail, 20000); addEventListener("musi-read", clear); addEventListener("musi-dm", mail);
    return () => { clearInterval(t); clearInterval(m); removeEventListener("musi-read", clear); removeEventListener("musi-dm", mail); };
  }, [user]);
  const plus = usePremium((s) => s.tier), ultra = usePremium((s) => s.ultra), wear = usePremium((s) => s.style);
  return (
    <div className={`cosmos relative flex h-dvh overflow-hidden ${wear?.look ? `look-${wear.look}` : ""}`} style={ready && bg && !wear?.look ? { background: bg } : undefined}>
      <aside className="hidden w-[76px] shrink-0 flex-col overflow-y-auto border-r border-white/5 px-3 pb-4 pt-7 md:flex lg:w-60">
        <Link href="/home" className="drag mb-7 flex justify-center lg:justify-start lg:px-3"><img src="/wordmark.png" alt="Musi" className="w-12 lg:w-32" /></Link>
        {[nav.filter(([, l]) => !quiet.includes(l)), nav.filter(([, l]) => quiet.includes(l))].map((group, i) => <nav key={i} aria-label={i ? "More" : "Main"} className={`flex flex-col gap-1 ${i ? "mt-auto pt-6" : ""}`}>{group.map(([Icon, label, href]) => { const on = path.startsWith(href); return (
          <Link key={label} href={href} title={label} aria-current={on ? "page" : undefined} className={`flex items-center justify-center gap-4 rounded-2xl px-4 lg:justify-start ${i ? "py-2 text-sm" : "py-3 text-[15px]"} ${on ? "bg-white/10 font-semibold text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}><Icon size={i ? 18 : 21} className={on ? "text-purple" : ""} /><span className="hidden lg:inline">{label}</span></Link>); })}</nav>)}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="drag flex items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:gap-4 md:px-6">
          <form role="search" className="flex min-w-0 flex-1 items-center gap-3 rounded-full bg-white/[.07] px-5 focus-within:bg-white/10 md:max-w-lg" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}><Search size={18} className="shrink-0 text-slate-400" /><input type="search" aria-label="Search Musi" placeholder="Search people, posts, gigs…" value={q} onChange={(e) => setQ(e.target.value)} className="w-full min-w-0 bg-transparent outline-none" /></form>
          <Link href="/messages" aria-label={dms ? `Messages, ${dms} new` : "Messages"} className="relative ml-auto shrink-0 p-2"><Mail size={20} />{!!dms && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-pink-600 px-1 text-[11px] font-bold">{dms > 99 ? "99+" : dms}</span>}</Link>
          <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className="relative shrink-0 p-2"><Bell size={20} className={wear?.bell ? `bell-${wear.bell}` : ""} />{!!unread && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-pink-600 px-1 text-[11px] font-bold">{unread > 99 ? "99+" : unread}</span>}</Link>
          <Link href="/profile" className="flex shrink-0 items-center gap-2">{ready && <><Avatar src={me.avatar} name={me.name || "You"} /><span className="hidden md:inline">{me.name || "You"}</span></>}</Link>
          <Link href="/login" className="chip hidden shrink-0 sm:flex">{ready && user ? roleOf(user, admins) : "Sign in"}</Link>
          <Link href={ultra ? "/ultra" : "/premium"} className="chip hidden shrink-0 !bg-purple !px-4 !py-2 lg:flex"><Crown size={16} />{ultra ? "musi ULTRA" : plus === "artist" ? "musi+ Artist" : plus ? "musi+" : "Upgrade"}</Link>
        </header>
        {ready && announcement && <p role="status" className="glass mx-3 mt-2 px-4 py-2">📣 {announcement}</p>}
        <div id="content" tabIndex={-1} className="min-h-0 flex-1 overflow-auto outline-none">{ready && children}<footer className="p-4 text-center text-xs text-slate-400">Musi – Made for Musicians · <a className="underline" href="https://www.tiktok.com/@musiformusicians" target="_blank" rel="noopener noreferrer">TikTok @musiformusicians</a> · musisupport@gmail.com</footer></div>
        {ready && <Player />}
        <Updates />
        {ready && user && <Calls />}
        {ready && user && <Gift />}
        {ready && user && <Stories />}
        {ready && user && <Back />}
        {ready && helper && <div className={spotify ? "max-xl:hidden" : /^\/(groups|live|events|collaborate|messages|ultra)/.test(path) ? "max-md:hidden" : "contents"}><Mascot /></div>}
        {menu && <div className="glass absolute inset-x-3 bottom-20 z-50 grid max-h-[70vh] grid-cols-3 gap-2 overflow-y-auto p-3 md:hidden">{nav.map(([Icon, label, href]) => <Link key={label} href={href} onClick={() => setMenu(false)} className="flex flex-col items-center gap-2 rounded-xl bg-line p-3 text-center text-xs"><Icon size={20} />{label}</Link>)}</div>}
        <nav aria-label="Main" className="flex shrink-0 border-t border-white/5 bg-[#110e18] pb-[env(safe-area-inset-bottom)] md:hidden">{nav.filter(([, l]) => ["Home", "Community", "Gigs", "Profile"].includes(l)).map(([Icon, label, href]) => <Link key={label} href={href} aria-current={path.startsWith(href) ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-1 py-3 text-[11px] ${path.startsWith(href) ? "text-purple" : "text-slate-400"}`}><Icon size={22} />{label}</Link>)}<button aria-expanded={menu} onClick={() => setMenu(!menu)} className="flex flex-1 flex-col items-center gap-1 py-3 text-[11px] text-slate-400"><Menu size={22} />More</button></nav>
      </div>
    </div>
  );
}
