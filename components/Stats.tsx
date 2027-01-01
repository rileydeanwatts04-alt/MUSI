"use client";
import Bones from "@/components/Bones";
import { useCall } from "@/lib/explore";
import { tierName } from "@/lib/premium";
type Day = { day: string; joined: number; posts: number };
type S = { members: number; joined: number; joined_before: number; active: number; posts: number; posts_before: number; songs: number; plays: number; comments: number; likes: number; groups: number; gigs: number; plans: Record<string, number>; paying: number; days: Day[] };
const short = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const Bars = ({ title, days, of }: { title: string; days: Day[]; of: "joined" | "posts" }) => { const top = Math.max(1, ...days.map((d) => d[of])); return <figure className="min-w-0 space-y-2"><figcaption className="font-semibold">{title}</figcaption><div className="flex h-36 items-end gap-1 border-b border-line">{days.map((d) => <div key={d.day} title={`${short(d.day)}: ${d[of]}`} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center text-xs"><span aria-hidden>{d[of] || ""}</span><span aria-hidden className="mx-auto w-full max-w-7 rounded-t bg-purple" style={{ height: `${(d[of] / top) * 82}%` }} /></div>)}</div><div aria-hidden className="flex justify-between text-xs text-slate-400"><span>{short(days[0].day)}</span><span>Today</span></div><ul className="sr-only">{days.map((d) => <li key={d.day}>{short(d.day)}: {d[of]}</li>)}</ul></figure>; };
// Counted from the real database each time it's opened.
export default function Stats() {
  const { data: s, note, load } = useCall<S>("musi_stats"); if (!s) return <Bones note={note} />;
  const was = (n: number) => `${n} the week before`, rows: [string, number, string][] = [["Members", s.members, `${s.joined} joined this week, ${was(s.joined_before)}`], ["Used Musi this week", s.active, "Signed-in people"], ["Posts this week", s.posts, was(s.posts_before)], ["Song plays this week", s.plays, `${s.songs} songs on Musi`], ["Likes this week", s.likes, ""], ["Comments this week", s.comments, ""], ["Groups", s.groups, ""], ["Gigs coming up", s.gigs, ""]];
  return <section className="glass space-y-6 p-5"><div className="flex items-center gap-3"><h2 className="mr-auto text-lg font-semibold">Numbers</h2><button className="chip !px-4 !py-2" onClick={load}>Refresh</button></div><p role="status" className="text-purple empty:hidden">{note}</p>
    <dl className="grid gap-x-8 sm:grid-cols-2">{rows.map(([n, v, more]) => <div key={n} className="flex items-baseline gap-3 border-b border-line py-3"><dt className="min-w-0 flex-1">{n}{more && <small className="block text-slate-400">{more}</small>}</dt><dd className="text-2xl font-bold">{v.toLocaleString("en-GB")}</dd></div>)}</dl>
    <div className="grid gap-6 lg:grid-cols-2"><Bars title="New members, last 14 days" days={s.days} of="joined" /><Bars title="Posts, last 14 days" days={s.days} of="posts" /></div>
    <div><h3 className="font-semibold">Memberships</h3><p className="text-slate-300">{s.paying} paying through Stripe.{" "}{Object.entries(s.plans).map(([t, n]) => `${tierName(t)}: ${n}`).join(", ")}{!!Object.keys(s.plans).length && " (gifts included)."}</p></div></section>;
}
