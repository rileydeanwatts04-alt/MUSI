"use client";
import { useCallback, useEffect, useState } from "react";
import { BadgeCheck } from "lucide-react";
import Avatar from "@/components/Avatar";
import { Line, Sheet, Words, plural } from "@/components/fans/Bits";
import { call, useCall } from "@/lib/explore";
import { db } from "@/lib/supabase";
type Mine = { verified: boolean; status: string; note: string; again: string | null };
// In Settings. An admin reads every request; nothing here can give the tick.
export default function Verify() {
  const [d, setD] = useState<Mine | null>(null), [open, setOpen] = useState(false), load = useCallback(async () => { const r = await call<Mine>("verify_mine"); setD(r.data); }, []);
  useEffect(() => { if (db) load(); }, [load]); if (!d) return null;
  const later = d.again && new Date(d.again) > new Date() ? new Date(d.again).toLocaleDateString("en-GB", { day: "numeric", month: "long" }) : "";
  return <section className="glass space-y-3 p-4"><h2 className="flex items-center gap-2 font-semibold"><BadgeCheck className="text-purple" />Get verified</h2>
    {d.verified ? <p>You’re verified. Your tick shows next to your name.</p> : d.status === "waiting" ? <p role="status">We’ve got your request. You’ll get a notification when it’s decided.</p> : <><p className="text-slate-300">A tick shows people it’s really you. It’s free, and it’s for artists, venues and businesses with a public page we can check.</p>{d.status === "no" && <p>Last time we couldn’t verify you.{d.note && ` ${d.note}`}{later && ` You can ask again on ${later}.`}</p>}{!later && <button className="rounded-full bg-purple px-5 py-2.5 font-semibold" onClick={() => setOpen(true)}>Ask to be verified</button>}</>}
    {open && <Sheet title="Ask to be verified" go="Send" onClose={() => setOpen(false)} save={async (f) => { const { error } = await call("verify_ask", { known: String(f.get("known")), why_: String(f.get("why")), link_: String(f.get("link")).trim() }); if (!error) load(); return error; }}><Line label="Name you’re known by" name="known" required minLength={2} maxLength={80} /><Line label="A public page that’s yours" name="link" type="url" required maxLength={300} placeholder="https://" /><Words label="Who are you?" name="why" required minLength={10} maxLength={600} placeholder="What you do, and anything that helps us check it’s you" /><p className="text-sm text-slate-400">Don’t send ID or passwords. We’ll never ask for them.</p></Sheet>}</section>;
}
type Ask = { id: string; name: string; avatar: string; known_as: string; why: string; link: string; at: string; joined: string; followers: number };
export function VerifyDesk() {
  const { data, note, load } = useCall<Ask[]>("verify_list"), [no, setNo] = useState<Ask | null>(null), [said, setSaid] = useState("");
  const decide = async (a: Ask, yes: boolean, words = "") => { const { error } = await call("verify_decide", { who: a.id, yes, note_: words }); if (!error) { setSaid(`${a.name} has been told.`); dispatchEvent(new Event("musi-waiting")); load(); } return error; };
  return <section className="glass space-y-3 p-5"><h2 className="flex items-center gap-2 text-lg font-semibold"><BadgeCheck className="text-purple" />Asking to be verified{!!data?.length && ` (${data.length})`}</h2><p role="status" className="text-purple empty:hidden">{said || note}</p>
    {data?.map((a) => <article key={a.id} className="space-y-3 rounded-2xl bg-line/40 p-4"><div className="flex items-center gap-3"><Avatar src={a.avatar || undefined} name={a.name} /><div className="min-w-0"><a href={`/user?id=${a.id}`} className="block truncate font-semibold underline">{a.name}</a><small className="text-slate-400">Known as {a.known_as}. {plural(a.followers, "follower")}, joined {new Date(a.joined).toLocaleDateString("en-GB")}</small></div></div><p className="whitespace-pre-wrap break-words">{a.why}</p><a href={a.link} target="_blank" rel="noopener noreferrer nofollow" className="block break-all text-purple underline">{a.link}</a><div className="flex flex-wrap gap-2"><button className="chip !bg-purple !px-5 !py-2" onClick={async () => { if (confirm(`Give ${a.name} the tick? Only do this if you’ve checked their page.`)) setSaid((await decide(a, true)) || `${a.name} is verified.`); }}>Verify</button><button className="chip !px-5 !py-2" onClick={() => setNo(a)}>Say no</button></div></article>)}
    {data && !data.length && <p className="text-slate-400">Nobody’s waiting.</p>}
    {no && <Sheet title={`Say no to ${no.name}`} go="Send" onClose={() => setNo(null)} save={(f) => decide(no, false, String(f.get("why")))}><Words label="Why? They’ll see this (optional)" name="why" maxLength={200} placeholder="We couldn’t open the page you sent." /></Sheet>}</section>;
}
