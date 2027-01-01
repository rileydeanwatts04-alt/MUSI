"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Alerts from "@/components/Alerts";
import Pull from "@/components/Pull";
import Create from "@/components/Create";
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
import { ChevronDown, Shirt, BriefcaseBusiness, Gamepad2, UserPlus, HeartHandshake, MicVocal, Globe2, Accessibility, AudioLines, CalendarHeart, Compass, IdCard, Handshake, Store, MessagesSquare, Radio, Gem, Bell, Mail, Crown, Folder, Music2, Home, Search, Settings, Sparkles, QrCode, Headphones, Menu, Lightbulb, Ticket, User, Users, UsersRound } from "lucide-react";
const all = [[Home, "Home", "/home"], [UsersRound, "Community", "/community"], [Mail, "Messages", "/messages"], [MessagesSquare, "Groups", "/groups"], [Compass, "Discover", "/discover"], [Globe2, "musiVISION", "/vision"], [CalendarHeart, "Events", "/events"], [MicVocal, "SING", "/sing"], [Gamepad2, "Play", "/play"], [Radio, "Live", "/live"], [Ticket, "Gigs", "/gigs"], [QrCode, "My Tickets", "/tickets"], [Handshake, "Bookings", "/bookings"], [BriefcaseBusiness, "Jobs", "/jobs"], [Store, "Market", "/market"], [Shirt, "Merch", "/merch"], [IdCard, "Passport", "/passport"], [Folder, "Library", "/library"], [Music2, "Spotify", "/spotify"], [User, "Profile", "/profile"], [AudioLines, "Studio", "/studio"], [Users, "Collabs", "/collaborate"], [UserPlus, "Invite", "/invite"], [HeartHandshake, "Donate", "/donate"], [Crown, "musi+", "/premium"], [Gem, "ULTRA", "/ultra"], [Lightbulb, "Ideas", "/ideas"], [Accessibility, "Accessibility", "/accessibility"], [Settings, "Settings", "/settings"], [Headphones, "Support", "/support"], [Sparkles, "Patch notes", "/patch-notes"]] as const;
// The menu in groups. Anything not listed here would go missing, so a check below puts strays in the last one.
const GROUPS: [string, string[]][] = [["", ["Home", "Discover", "Messages", "Profile"]], ["People", ["Community", "Groups", "Collabs", "Invite"]], ["Live and gigs", ["Live", "Events", "Gigs", "My Tickets", "Bookings"]], ["Sing and play", ["musiVISION", "SING", "Play"]], ["My music", ["Studio", "Library", "Spotify", "Passport"]], ["Work and shop", ["Jobs", "Market", "Merch"]], ["Membership", ["musi+", "ULTRA", "Donate"]], ["Help", ["Ideas", "Support", "Accessibility", "Patch notes", "Settings"]]];
const FOLDED = ["Work and shop", "Membership", "Help"]; // Folded until someone opens them.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const me = useStudio((s) => s.me);
  const router = useRouter(), spotify = useSpotify((s) => !!s.now); // The mascot steps aside so it never covers the Spotify player, or the Send button in chats on a phone.
  const [announcement, setAnnouncement] = useState(""), [unread, setUnread] = useState(0), [dms, setDms] = useState(0), [menu, setMenu] = useState(false), [q, setQ] = useState("");
  const user = useAuth((s) => s.user), admins = useAuth((s) => s.admins);
  // Merch stays out of the menu for everyone until the shop opens. The founder gets to it from Admin.
  const [merch, setMerch] = useState(false), [apple, setApple] = useState(false), nav = all.filter(([, l]) => (merch || l !== "Merch") && !(apple && l === "Donate")); const groups = GROUPS.map(([g, l], i) => [g, [...l.flatMap((x) => nav.filter((n) => n[1] === x)), ...(i === GROUPS.length - 1 ? nav.filter((n) => !GROUPS.some((y) => y[1].includes(n[1]))) : [])]] as const).filter((g) => g[1].length);
  const [shut, setShut] = useState<string[]>(FOLDED), fold = (g: string) => setShut((l) => { const n = l.includes(g) ? l.filter((x) => x !== g) : [...l, g]; try { localStorage.setItem("musi-menu", JSON.stringify(n)); } catch {} return n; }), here = (href: string) => path === href || path.startsWith(`${href}/`);
  useEffect(() => { try { const l = JSON.parse(localStorage.getItem("musi-menu") ?? "null"); if (Array.isArray(l)) setShut(l.filter((x) => typeof x === "string")); } catch {} }, []);
  useEffect(() => setApple(iphone()), []); useEffect(() => { if (user && db) db.rpc("merch_get").then(({ data }) => setMerch(!!data?.open)); }, [user]);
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
        {ready && user && <Create side />}
        <nav aria-label="Main" className="flex flex-1 flex-col">{groups.map(([g, list]) => { const now = list.some((x) => here(x[2])), open = !g || !shut.includes(g) || now, id = `menu-${g.replace(/\W/g, "-")}`; return <div key={g} className={g ? "max-lg:mt-2 max-lg:border-t max-lg:border-white/10 max-lg:pt-2 lg:mt-4" : ""}>
          {g && <button aria-expanded={open} aria-controls={id} onClick={() => fold(g)} className="hidden w-full items-center justify-between rounded-xl px-4 py-1.5 text-left text-[13px] font-semibold text-slate-300 hover:bg-white/5 lg:flex">{g}<ChevronDown size={16} className={`text-slate-500 transition-transform ${open ? "" : "-rotate-90"}`} /></button>}
          <div id={id} className={`flex flex-col gap-0.5 ${open ? "" : "lg:hidden"}`}>{list.map(([Icon, label, href]) => { const on = here(href); return <Link key={label} href={href} title={label} aria-current={on ? "page" : undefined} className={`flex items-center justify-center gap-4 rounded-2xl px-4 py-2.5 text-[15px] lg:justify-start ${on ? "bg-white/10 font-semibold text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}><Icon size={20} className={`shrink-0 ${on ? "text-purple" : ""}`} /><span className="hidden lg:inline">{label}</span></Link>; })}</div></div>; })}</nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="drag flex items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:gap-4 md:px-6">
          <form role="search" className="flex min-w-0 flex-1 items-center gap-3 rounded-full bg-white/[.07] px-5 focus-within:bg-white/10 md:max-w-lg" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}><Search size={18} className="shrink-0 text-slate-400" /><input type="search" aria-label="Search Musi" placeholder="Search Musi" value={q} onChange={(e) => setQ(e.target.value)} className="w-full min-w-0 bg-transparent outline-none" /></form>
          <Link href="/messages" aria-label={dms ? `Messages, ${dms} new` : "Messages"} className="relative ml-auto shrink-0 p-2"><Mail size={20} />{!!dms && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-pink-600 px-1 text-[11px] font-bold">{dms > 99 ? "99+" : dms}</span>}</Link>
          <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className="relative shrink-0 p-2"><Bell size={20} className={wear?.bell ? `bell-${wear.bell}` : ""} />{!!unread && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-pink-600 px-1 text-[11px] font-bold">{unread > 99 ? "99+" : unread}</span>}</Link>
          <Link href="/profile" className="flex shrink-0 items-center gap-2">{ready && <><Avatar src={me.avatar} name={me.name || "You"} /><span className="hidden md:inline">{me.name || "You"}</span></>}</Link>
          {ready && (!user || roleOf(user, admins) !== "Member") && <Link href={user ? "/settings" : "/login"} className="chip hidden shrink-0 sm:flex">{user ? roleOf(user, admins) : "Sign in"}</Link>}
          <Link href={ultra ? "/ultra" : "/premium"} className="chip hidden shrink-0 !bg-purple !px-4 !py-2 lg:flex"><Crown size={16} />{ultra ? "musi ULTRA" : plus === "artist" ? "musi+ Artist" : plus ? "musi+" : "Upgrade"}</Link>
        </header>
        {ready && announcement && <p role="status" className="glass mx-3 mt-2 px-4 py-2">{announcement}</p>}
        <Pull />
        <div id="content" tabIndex={-1} className="min-h-0 flex-1 overflow-auto overscroll-y-contain outline-none">{ready && (user || /^\/(terms|privacy|login)/.test(path)) && children}<footer className="flex flex-wrap justify-center gap-x-5 gap-y-1 px-5 pb-24 pt-8 text-center text-xs text-slate-400 md:pb-6"><span>Musi, made for musicians</span><a className="underline" href="https://www.tiktok.com/@musiformusicians" target="_blank" rel="noopener noreferrer">TikTok @musiformusicians</a><Link className="underline" href="/support">Support</Link><Link className="underline" href="/terms">Terms</Link><Link className="underline" href="/privacy">Privacy</Link></footer></div>
        {ready && <Player />}
        <Updates />
        {ready && user && <Calls />}
        {ready && user && <Alerts />}
        {ready && user && <Gift />}
        {ready && user && <Stories />}
        {ready && user && <Back />}
        {ready && helper && <div className={spotify ? "max-xl:hidden" : /^\/(groups|live|events|collaborate|messages|ultra)/.test(path) ? "max-md:hidden" : "contents"}><Mascot /></div>}
        {menu && <nav aria-label="Everything in Musi" className="absolute inset-x-3 bottom-20 z-50 max-h-[72vh] rounded-[24px] border border-line bg-[#171223] shadow-2xl space-y-4 overflow-y-auto p-4 md:hidden">{groups.map(([g, list]) => <div key={g}>{g && <h2 className="mb-2 text-sm font-semibold text-slate-300">{g}</h2>}<div className="grid grid-cols-4 gap-2">{list.map(([Icon, label, href]) => <Link key={label} href={href} onClick={() => setMenu(false)} aria-current={here(href) ? "page" : undefined} className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-3 text-center text-xs leading-tight ${here(href) ? "bg-purple text-white" : "bg-line"}`}><Icon size={20} />{label}</Link>)}</div></div>)}</nav>}
        <nav aria-label="Main" className="grid shrink-0 grid-cols-5 items-center border-t border-white/10 bg-[#110e18] pb-[env(safe-area-inset-bottom)] md:hidden">{["Home", "Community", "", "Gigs"].map((l) => { const n = nav.find((x) => x[1] === l); if (!n) return ready && user ? <Create key="create" /> : <span key="create" />; const [Icon, label, href] = n, on = here(href) && !menu; return <Link key={label} href={href} onClick={() => setMenu(false)} aria-current={here(href) ? "page" : undefined} className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[11px] max-[370px]:text-[10px] ${on ? "font-semibold text-white" : "text-slate-400"}`}><span className={`grid h-8 w-12 place-items-center rounded-full ${on ? "bg-purple/30 text-purple" : ""}`}><Icon size={22} /></span>{label}</Link>; })}<button aria-expanded={menu} onClick={() => setMenu(!menu)} className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[11px] max-[370px]:text-[10px] ${menu ? "font-semibold text-white" : "text-slate-400"}`}><span className={`grid h-8 w-12 place-items-center rounded-full ${menu ? "bg-purple/30 text-purple" : ""}`}><Menu size={22} /></span>More</button></nav>
      </div>
    </div>
  );
}
