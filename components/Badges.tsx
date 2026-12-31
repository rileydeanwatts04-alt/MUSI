"use client";
import { Medal, Users, Globe2, Scale, AudioLines, Award, Crown, FlaskConical, Gem, Gift, HandHeart, Handshake, Headphones, Heart, HeartHandshake, Mic2, Shield, ShieldCheck, Sparkles, Star, Trophy, type LucideIcon } from "lucide-react";
import { label } from "@/lib/badges";
import { useStudio } from "@/lib/store";
import { flag } from "@/lib/vision";

const LOOK: Record<string, [LucideIcon, string, string]> = {
  artist: [Mic2, "#c084fc", "#7e22ce"], "artist-of-the-month": [Award, "#fcd34d", "#b45309"], "rising-star": [Star, "#fdba74", "#c2410c"], "competition-winner": [Trophy, "#fde047", "#a16207"], "community-legend": [Sparkles, "#f0abfc", "#a21caf"], vip: [Gem, "#a5b4fc", "#4338ca"],
  "musivision-council": [Scale, "#5eead4", "#0f766e"], "musivision-champion": [Crown, "#fde68a", "#d97706"], "musivision-contestant": [Globe2, "#f0abfc", "#7e22ce"],
  "super-fan": [Heart, "#f9a8d4", "#be185d"], "loyal-fan": [HeartHandshake, "#fda4af", "#be123c"], "top-listener": [Headphones, "#7dd3fc", "#0369a1"], supporter: [HandHeart, "#86efac", "#15803d"], "gifted-sub": [Gift, "#5eead4", "#0f766e"], "founding-member": [Medal, "#fde68a", "#b45309"], bandleader: [Users, "#f9a8d4", "#7c3aed"], "beta-tester": [FlaskConical, "#bef264", "#4d7c0f"],
};
const TAGS: Record<string, [LucideIcon, string, string]> = { partner: [Handshake, "Partner", "bg-gradient-to-r from-amber-300 to-amber-500 text-[#2b1500] ring-amber-200"], founder: [Crown, "Founder", "bg-amber-400/15 text-amber-300 ring-amber-300/30"], admin: [ShieldCheck, "Admin", "bg-rose-400/15 text-rose-300 ring-rose-300/30"], staff: [AudioLines, "Staff", "bg-violet-400/20 text-violet-200 ring-violet-300/35"], moderator: [Shield, "Mod", "bg-sky-400/15 text-sky-300 ring-sky-300/30"] };
const ORDER = ["verified", "partner", "founder", "staff", "admin", "moderator"];

const Tick = ({ size }: { size: number }) => <svg role="img" aria-label="Verified" width={size} height={size} viewBox="0 0 24 24" className="shrink-0"><title>Verified</title><path d="M12 1.6l2.6 2.1 3.3-.4 1.2 3.1 3.1 1.2-.4 3.3L23.9 12l-2.1 2.6.4 3.3-3.1 1.2-1.2 3.1-3.3-.4L12 23.9l-2.6-2.1-3.3.4-1.2-3.1-3.1-1.2.4-3.3L.1 12l2.1-2.6-.4-3.3 3.1-1.2 1.2-3.1 3.3.4z" fill="#a855f7" /><path d="M7.4 12.4l3.1 3.1 6.2-6.6" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
// Only the one account marked official in the database gets this: a gold-edged seal with Musi's note inside.
export function Official({ big = false }: { big?: boolean }) {
  const s = big ? 26 : 19;
  return <span className={`inline-flex shrink-0 items-center rounded-full bg-gradient-to-r from-purple/40 to-fuchsia-500/20 font-semibold leading-none text-white ring-1 ring-inset ring-purple/60 ${big ? "gap-2 py-1.5 pl-1.5 pr-4 text-sm" : "gap-1.5 py-0.5 pl-0.5 pr-2.5 text-[11px]"}`}><svg aria-hidden width={s} height={s} viewBox="0 0 24 24" className="shrink-0"><path d="M12 .6l2.8 2.2 3.5-.4 1.3 3.3 3.3 1.3-.4 3.5L24 12l-1.5 2.5.4 3.5-3.3 1.3-1.3 3.3-3.5-.4L12 23.4l-2.8-1.2-3.5.4-1.3-3.3-3.3-1.3.4-3.5L0 12l1.5-1.5-.4-3.5 3.3-1.3 1.3-3.3 3.5.4z" fill="#fcd34d" /><circle cx="12" cy="12" r="8.6" fill="#7c3aed" /><path d="M10.4 15.4V7.6l5-1.2v7.4" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" /><ellipse cx="8.8" cy="15.5" rx="2.1" ry="1.7" fill="#fff" /><ellipse cx="13.8" cy="13.9" rx="2.1" ry="1.7" fill="#fff" /></svg>Official Musi account</span>;
}
// The moving musi+ badge. The database works out who has it, so it goes by itself when a membership ends.
export function PlusBadge({ tier, big = false }: { tier?: string | null; big?: boolean }) { if (!tier) return null; if (tier === "ultra") return <span title="musi ULTRA member" className={`ultra-badge shrink-0 ${big ? "px-3.5 py-2 text-sm" : "px-2 py-1 text-[11px]"}`}><Gem size={big ? 15 : 11} strokeWidth={2.5} aria-hidden />{big ? "musi ULTRA" : "ULTRA"}</span>; const name = tier === "artist" ? "musi+ Artist" : "musi+"; return <span title={`${name} member`} className={`plus-badge shrink-0 ${big ? "px-3.5 py-2 text-sm" : "px-2 py-1 text-[11px]"}`}>{tier === "artist" ? <Mic2 size={big ? 15 : 11} aria-hidden /> : <Crown size={big ? 15 : 11} aria-hidden />}{big ? name : "musi+"}</span>; }
// One badge as a clean round icon.
export function Badge({ id, size = 20 }: { id: string; size?: number }) {
  if (id === "verified") return <Tick size={size} />;
  if (id.startsWith("country-")) return <img src={flag(id.slice(8))} alt={label(id)} title={label(id)} className="shrink-0 rounded-full object-cover ring-1 ring-white/50" style={{ width: size, height: size }} />;
  const tag = TAGS[id], [Icon, a, b] = LOOK[id] ?? [tag?.[0] ?? Star, "#c4b5fd", "#6d28d9"];
  return <span role="img" aria-label={label(id)} title={label(id)} className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: `linear-gradient(145deg,${a},${b})` }}><Icon size={size * 0.58} strokeWidth={2.4} color="#fff" aria-hidden /></span>;
}
export function Tag({ id, big = false }: { id: string; big?: boolean }) { const [Icon, name, look] = TAGS[id]; return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full font-semibold leading-none ring-1 ring-inset ${look} ${big ? "px-3 py-2 text-sm" : "px-2 py-1 text-[11px]"}`}><Icon size={big ? 15 : 11} strokeWidth={2.5} aria-hidden />{name}</span>; }

// Beside a name: a tick, one team tag and up to three icons. With `full`, every badge with its name.
export default function Badges({ list, role, who = "me", full = false, max = 3, official = false, plus }: { plus?: string | null; max?: number; official?: boolean; list?: string[]; role?: string; who?: string; full?: boolean }) {
  const local = useStudio((s) => s.badges[who]), all = Array.from(new Set([...(list ?? local ?? []), ...(role && TAGS[role] ? [role] : [])]));
  if (official) return <Official big={full} />;
  if (!all.length) return plus ? <PlusBadge tier={plus} big={full} /> : null;
  const top = ORDER.filter((x) => all.includes(x)), rest = all.filter((x) => !ORDER.includes(x)).sort((a, b) => Number(/^(country-|musivision)/.test(b)) - Number(/^(country-|musivision)/.test(a))), tags = top.filter((x) => x !== "verified");
  if (full) return <span className="flex flex-wrap items-center gap-2"><PlusBadge tier={plus} big />{top.map((x) => x === "verified" ? <span key={x} className="inline-flex items-center gap-1.5 rounded-full bg-white/[.06] py-1.5 pl-2 pr-3 text-sm font-semibold"><Tick size={18} />Verified</span> : <Tag key={x} id={x} big />)}{rest.map((x) => <span key={x} className="inline-flex items-center gap-2 rounded-full bg-white/[.06] py-1 pl-1 pr-3 text-sm font-medium"><Badge id={x} size={24} />{label(x)}</span>)}</span>;
  return <span className="inline-flex shrink-0 items-center gap-1.5">{top.includes("verified") && <Tick size={17} />}{tags[0] && <Tag id={tags[0]} />}<PlusBadge tier={plus} />{rest.slice(0, max).map((x) => <Badge key={x} id={x} size={18} />)}{rest.length > max && <small className="text-slate-400" title={rest.slice(max).map(label).join(", ")}>+{rest.length - max}</small>}</span>;
}
