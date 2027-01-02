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
import Spotify from "@/components/spotify/Player";
import Player from "@/components/sig/Player";
import { useSpotify } from "@/lib/spotify";
import Hello from "@/components/Hello";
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
import { BookOpen, ChevronDown, CircleHelp, Map as MapIcon, Shirt, BriefcaseBusiness, Gamepad2, UserPlus, HeartHandshake, MicVocal, Globe2, Accessibility, AudioLines, CalendarHeart, Compass, IdCard, Handshake, Store, MessagesSquare, Radio, Gem, Bell, Mail, Crown, Folder, Music2, House, CalendarDays, Home, Search, Settings, Sparkles, QrCode, Headphones, Lightbulb, Ticket, User, Users, UsersRound, X } from "lucide-react";
const BAR = [["Home", House], ["Discover", Compass], null, ["Gigs", CalendarDays], ["Profile", User]] as const;
const all = [[Home, "Home", "/home"], [UsersRound, "Community", "/community"], [Mail, "Messages", "/messages"], [MessagesSquare, "Groups", "/groups"], [Compass, "Discover", "/discover"], [Globe2, "musiVISION", "/vision"], [CalendarHeart, "Events", "/events"], [MicVocal, "SING", "/sing"], [Gamepad2, "Play", "/play"], [Radio, "Live", "/live"], [Ticket, "Gigs", "/gigs"], [MapIcon, "Map", "/map"], [QrCode, "My Tickets", "/tickets"], [Handshake, "Bookings", "/bookings"], [BriefcaseBusiness, "Jobs", "/jobs"], [Store, "Market", "/market"], [Shirt, "Merch", "/merch"], [IdCard, "Passport", "/passport"], [Folder, "Library", "/library"], [Music2, "Spotify", "/spotify"], [User, "Profile", "/profile"], [AudioLines, "Studio", "/studio"], [Users, "Collabs", "/collaborate"], [UserPlus, "Invite", "/invite"], [HeartHandshake, "Donate", "/donate"], [Crown, "musi+", "/premium"], [Gem, "ULTRA", "/ultra"], [Lightbulb, "Ideas", "/ideas"], [Accessibility, "Accessibility", "/accessibility"], [Settings, "Settings", "/settings"], [BookOpen, "Guide", "/guide"], [Headphones, "Support", "/support"], [Sparkles, "Patch notes", "/patch-notes"]] as const;
// The menu in groups. Anything not listed here would go missing, so a check below puts strays in the last one.
const GROUPS: [string, string[]][] = [["", ["Home", "Discover", "Messages", "Profile"]], ["People", ["Community", "Groups", "Collabs", "Invite"]], ["Live and gigs", ["Live", "Map", "Gigs", "Events", "My Tickets", "Bookings"]], ["Sing and play", ["musiVISION", "SING", "Play"]], ["My music", ["Studio", "Library", "Spotify", "Passport"]], ["Work and shop", ["Jobs", "Market", "Merch"]], ["Membership", ["musi+", "ULTRA", "Donate"]], ["Help", ["Guide", "Ideas", "Support", "Accessibility", "Patch notes", "Settings"]]];
const FOLDED = ["Work and shop", "Membership", "Help"]; // Folded until someone opens them.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const me = useStudio((s) => s.me);
  const router = useRouter(); // The mascot steps aside so it never covers the Spotify player, or the Send button in chats on a phone.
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
  useEffect(() => { const own = accent === "168 85 247", r = document.documentElement.style; r.setProperty("--accent", own ? "128 36 255" : accent); r.setProperty("--accent-ink", own ? "172 112 255" : accent); r.setProperty("--deep", own ? "92%" : "80%"); }, [accent]);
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
    <div data-shell className={`cosmos absolute inset-x-0 top-0 flex overflow-hidden ${wear?.look ? `look-${wear.look}` : ""}`} style={ready && bg && !wear?.look ? { background: bg } : undefined}>
      <aside className="hidden w-[76px] shrink-0 flex-col overflow-y-auto border-r border-white/5 px-3 pb-4 pt-7 md:flex lg:w-60">
        <Link href="/home" className="drag mb-7 flex justify-center lg:justify-start lg:px-3"><img src="/wordmark.png" alt="Musi" className="w-12 lg:w-32" /></Link>
        {ready && user && <Create side />}
        <nav aria-label="Main" className="flex flex-1 flex-col">{groups.map(([g, list]) => { const now = list.some((x) => here(x[2])), open = !g || !shut.includes(g) || now, id = `menu-${g.replace(/\W/g, "-")}`; return <div key={g} className={g ? "max-lg:mt-2 max-lg:border-t max-lg:border-white/10 max-lg:pt-2 lg:mt-4" : ""}>
          {g && <button aria-expanded={open} aria-controls={id} onClick={() => fold(g)} className="hidden w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-[13px] font-semibold text-slate-300 hover:bg-white/5 lg:flex">{g}<ChevronDown size={16} className={`text-slate-500 transition-transform ${open ? "" : "-rotate-90"}`} /></button>}
          <div id={id} className={`flex flex-col gap-0.5 ${open ? "" : "lg:hidden"}`}>{list.map(([Icon, label, href]) => { const on = here(href); return <Link key={label} href={href} title={label} aria-current={on ? "page" : undefined} className={`side relative flex items-center justify-center gap-3.5 rounded-xl px-3 lg:justify-start ${g ? "py-2" : "py-2.5 text-base font-semibold"} ${on ? "font-semibold text-white" : g ? "text-slate-400 hover:text-white" : "text-slate-200 hover:text-white"}`}><Icon size={g ? 20 : 22} strokeWidth={on ? 2.2 : 1.8} className={`shrink-0 ${on ? "text-purple" : ""}`} /><span className="hidden lg:inline">{label}</span></Link>; })}</div></div>; })}</nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="drag flex items-center gap-1 px-4 pb-2 pt-[max(.75rem,env(safe-area-inset-top))] sm:gap-3 md:px-6 md:pt-4">
          <Link href="/home" className="mr-auto py-1 md:hidden"><img src="/wordmark.png" alt="Musi" className="h-8 w-auto" /></Link>
          <form role="search" className="line-in mr-auto hidden min-w-0 flex-1 md:flex md:max-w-md" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}><Search size={18} className="shrink-0 text-slate-400" /><input type="search" aria-label="Search Musi" placeholder="Search artists, songs, gigs…" value={q} onChange={(e) => setQ(e.target.value)} /></form>
          <Link href="/search" aria-label="Search" className="press grid h-11 w-11 shrink-0 place-items-center md:hidden"><Search size={23} /></Link>
          {ready && user && helper && <button aria-label="Ask for help" title="Ask for help" className="press hidden h-11 w-11 shrink-0 place-items-center md:grid" onClick={() => dispatchEvent(new Event("musi-help"))}><CircleHelp size={21} /></button>}
          <Link href="/messages" aria-label={dms ? `Messages, ${dms} new` : "Messages"} className="press relative grid h-11 w-11 shrink-0 place-items-center"><Mail size={22} />{!!dms && <span className="absolute right-0 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-purple px-1 text-[11px] font-bold text-white">{dms > 99 ? "99+" : dms}</span>}</Link>
          <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className="press relative grid h-11 w-11 shrink-0 place-items-center"><Bell size={22} className={wear?.bell ? `bell-${wear.bell}` : ""} />{!!unread && <span className="absolute right-0 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-purple px-1 text-[11px] font-bold text-white">{unread > 99 ? "99+" : unread}</span>}</Link>
          {ready && <button aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)} className="press relative ml-1 shrink-0 rounded-full ring-2 ring-purple ring-offset-2 ring-offset-[#07050c] md:hidden"><Avatar src={me.avatar} name={me.name || "You"} className="h-9 w-9" /></button>}
          <Link href="/profile" className="hidden shrink-0 items-center gap-2 md:flex">{ready && <><Avatar src={me.avatar} name={me.name || "You"} /><span className="max-w-36 truncate font-semibold">{me.name || "You"}</span></>}</Link>
          {ready && (!user || roleOf(user, admins) !== "Member") && <Link href={user ? "/settings" : "/login"} className="chip hidden shrink-0 lg:flex">{user ? roleOf(user, admins) : "Sign in"}</Link>}
          <Link href={ultra ? "/ultra" : "/premium"} className="hidden shrink-0 font-semibold text-purple hover:underline lg:block">{ultra ? "musi ULTRA" : plus === "artist" ? "musi+ Artist" : plus ? "musi+" : "Upgrade"}</Link>
        </header>
        {ready && announcement && <p role="status" className="glass mx-3 mt-2 px-4 py-2">{announcement}</p>}
        <Pull />
        <div id="content" tabIndex={-1} className="min-h-0 flex-1 overflow-auto overscroll-y-contain outline-none">{ready && (user || /^\/(terms|privacy|login)/.test(path)) && children}<footer className="flex flex-wrap justify-center gap-x-5 gap-y-1 p-5 text-center text-xs text-slate-400"><span>Musi, made for musicians</span><a className="underline" href="https://www.tiktok.com/@musiformusicians" target="_blank" rel="noopener noreferrer">TikTok @musiformusicians</a><Link className="underline" href="/support">Support</Link><Link className="underline" href="/terms">Terms</Link><Link className="underline" href="/privacy">Privacy</Link></footer></div>
        {ready && <Spotify />}
        {ready && user && <Player />}
        <Updates />
        {ready && user && <Calls />}
        {ready && user && <Alerts />}
        {ready && user && <Gift />}
        {ready && user && <Stories />}
        {ready && user && <Hello />}
        {ready && user && <Back />}
        {ready && helper && <Mascot />}
        {menu && <div className="fixed inset-0 z-[70] bg-black/70 md:hidden" onClick={() => setMenu(false)}><nav aria-label="Everything in Musi" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === "Escape" && setMenu(false)} className="sheet absolute inset-x-0 bottom-0 max-h-[86dvh] space-y-5 overflow-y-auto rounded-t-3xl border-t border-[#3a2564] bg-[#0f0919] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3"><div className="flex items-center gap-3"><Avatar src={me.avatar} name={me.name || "You"} className="h-12 w-12 text-lg" /><Link href="/profile" onClick={() => setMenu(false)} className="min-w-0 flex-1"><b className="block truncate text-lg">{me.name || "You"}</b><span className="text-purple">See your profile</span></Link><button aria-label="Close menu" autoFocus className="grid h-11 w-11 place-items-center" onClick={() => setMenu(false)}><X size={22} /></button></div>{groups.map(([g, list]) => <div key={g || "main"}>{g && <h2 className="mb-2 text-sm font-semibold text-slate-400">{g}</h2>}<div className="grid grid-cols-4 gap-2 max-[350px]:grid-cols-3">{list.map(([Icon, label, href]) => <Link key={label} href={href} onClick={() => setMenu(false)} aria-current={here(href) ? "page" : undefined} className={`press flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center text-[11px] font-semibold leading-tight ring-1 ${here(href) ? "bg-purple/25 text-white ring-purple" : "bg-[#171027] ring-[#2a1d45]"}`}><Icon size={22} className="shrink-0 text-purple" />{label}</Link>)}</div></div>)}{helper && <button className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#171027] py-3.5 font-semibold ring-1 ring-[#2a1d45]" onClick={() => { setMenu(false); dispatchEvent(new Event("musi-help")); }}><CircleHelp size={20} className="text-purple" />Help</button>}</nav></div>}
        <nav aria-label="Main" className="bar-main relative grid shrink-0 grid-cols-5 items-end border-t border-white/10 bg-[#0a0613] pb-[max(.6rem,env(safe-area-inset-bottom))] pt-2 md:hidden">{BAR.map((x) => { if (!x) return ready && user ? <Create key="create" /> : <span key="create" />; const [label, Icon] = x, n = nav.find((y) => y[1] === label)!, on = here(n[2]); return <Link key={label} href={n[2]} aria-current={on ? "page" : undefined} className={`press flex min-w-0 flex-col items-center gap-1 text-[11px] font-semibold ${on ? "text-purple" : "text-slate-400"}`}><Icon size={25} strokeWidth={on ? 2.2 : 1.8} fill={on && (label === "Home" || label === "Profile") ? "currentColor" : "none"} />{label}</Link>; })}</nav>
      </div>
    </div>
  );
}
