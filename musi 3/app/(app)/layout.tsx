"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { useStudio } from "@/lib/store";
import { Bell, Globe, Home, Library, AudioLines, Search, SlidersVertical, User, Users } from "lucide-react";
const nav = [[Home, "Home", "/home"], [SlidersVertical, "Studio", "/studio"], [Library, "Library", "/library"], [Users, "Collaborate", "/collaborate"], [Globe, "Community", "/community"], [User, "Profile", "/profile"]] as const;
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const me = useStudio((s) => s.me);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      <aside className="flex w-[72px] shrink-0 flex-col gap-1 border-r border-line bg-[#0e0f17] p-2 lg:w-52">
        <Link href="/" className="mb-4 flex items-center justify-center gap-2 py-2 text-2xl font-bold text-white lg:justify-start lg:px-2"><AudioLines size={30} className="text-purple" /><span className="hidden lg:inline">Musi</span></Link>
        {nav.map(([Icon, label, href]) => <Link key={href} href={href} className={`flex items-center justify-center gap-3 rounded-lg p-3 transition lg:justify-start ${path.startsWith(href) ? "bg-gradient-to-r from-purple to-[#7c3aed] text-white shadow-lg shadow-purple/30" : "text-slate-300 hover:bg-panel"}`}><Icon size={19} /><span className="hidden lg:inline">{label}</span></Link>)}
        <div className="mt-auto hidden rounded-xl border border-line bg-gradient-to-br from-purple/20 to-transparent p-3 lg:block"><b>Musi Studio</b><p className="mb-2 text-xs text-slate-400">Your music workspace.</p><Link href="/studio" className="block rounded-lg bg-purple py-2 text-center font-semibold text-white">Open Studio</Link></div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-4 border-b border-line px-6 py-3">
          <Link href="/library" className="mr-auto flex w-full max-w-lg items-center gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-slate-500"><Search size={16} />Search projects, sounds, loops…</Link>
          <Bell size={19} aria-label="Notifications" />
          <Link href="/profile" aria-label="Profile">{ready && <Avatar src={me.avatar} name={me.name} />}</Link>
        </header>
        <div className="min-h-0 flex-1 overflow-auto">{ready && children}</div>
      </div>
    </div>
  );
}
