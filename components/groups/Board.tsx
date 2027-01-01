"use client";
import { useState } from "react";
import { CalendarDays, CalendarPlus, ChevronDown, MapPin, Pin } from "lucide-react";
import { Line, Sheet, Words } from "@/components/fans/Bits";
import { call, when } from "@/lib/explore";
export type GroupEvent = { id: string; title: string; about: string; place: string; starts_at: string; by: string; mine: boolean; going: number; me: boolean };
export type BoardData = { notice: string; notice_at: string | null; featured: boolean; events: GroupEvent[] };
// The pinned notice and what's coming up, at the top of a group.
export default function Board({ id, data, leads, runs, can, reload, say }: { id: string; data: BoardData; leads: boolean; runs: boolean; can: boolean; reload: () => void; say: (n: string) => void }) {
  const [open, setOpen] = useState<"" | "notice" | "event">(""), [more, setMore] = useState(false), [busy, setBusy] = useState("");
  const act = async (name: string, args: Record<string, unknown>) => { const { error } = await call(name, args); reload(); return error; };
  const list = more ? data.events : [], next = data.events[0];
  if (!data.notice && !data.events.length && !leads) return null;
  return <section aria-label="Notice and events" className="max-h-[45vh] shrink-0 space-y-2 overflow-y-auto">
    {data.notice && <div className="flex max-h-28 items-start gap-3 overflow-y-auto rounded-2xl bg-purple/20 px-4 py-3"><Pin size={18} className="mt-0.5 shrink-0 text-purple" /><p className="min-w-0 flex-1 whitespace-pre-wrap break-words">{data.notice}</p>{leads && <button className="shrink-0 text-sm underline" onClick={() => setOpen("notice")}>Change</button>}</div>}
    {next && <button aria-expanded={more} className="flex w-full items-center gap-3 rounded-2xl bg-line/60 px-4 py-3 text-left" onClick={() => setMore(!more)}><CalendarDays size={18} className="shrink-0 text-purple" /><span className="min-w-0 flex-1 truncate"><b>{next.title}</b> <span className="text-slate-300">{when(next.starts_at)}{data.events.length > 1 && `, and ${data.events.length - 1} more`}</span></span><ChevronDown size={18} className={`shrink-0 ${more ? "rotate-180" : ""}`} /></button>}
    {list.map((e) => <article key={e.id} className="glass flex flex-wrap items-center gap-3 p-4"><div className="min-w-0 flex-1 basis-52"><b className="block break-words">{e.title}</b><p className="text-sm text-slate-300">{when(e.starts_at)}</p>{e.place && <p className="flex items-center gap-1 text-sm text-slate-300"><MapPin size={14} className="shrink-0" />{e.place}</p>}{e.about && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-300">{e.about}</p>}</div>
      <span className="text-sm text-slate-400">{e.going} going</span>{can && <button aria-pressed={e.me} disabled={busy === e.id} className={`chip !px-4 !py-2 ${e.me ? "ring-2 ring-purple" : "!bg-purple"}`} onClick={async () => { setBusy(e.id); say(await act("group_event_go", { e: e.id, on_: !e.me })); setBusy(""); }}>{e.me ? "You’re going" : "I’m going"}</button>}
      {(e.mine || runs) && <button className="text-sm text-red-400 underline" aria-label={`Remove ${e.title}`} onClick={async () => { if (confirm(`Remove “${e.title}”?`)) say(await act("group_event_drop", { e: e.id })); }}>Remove</button>}</article>)}
    {leads && <div className="flex flex-wrap gap-2">{!data.notice && <button className="chip !px-4 !py-2" onClick={() => setOpen("notice")}><Pin size={15} />Put up a notice</button>}<button className="chip !px-4 !py-2" onClick={() => setOpen("event")}><CalendarPlus size={15} />Add an event</button></div>}
    {open === "notice" && <Sheet title="Notice" go="Save" onClose={() => setOpen("")} save={(f) => act("group_notice", { g: id, words: String(f.get("words")) })}><Words label="What should everyone know?" name="words" maxLength={500} defaultValue={data.notice} /><p className="text-sm text-slate-400">It stays at the top of the group and everyone gets told. Leave it empty to take it down.</p></Sheet>}
    {open === "event" && <Sheet title="Add an event" go="Add it" onClose={() => setOpen("")} save={async (f) => { const at = new Date(String(f.get("at"))); return Number.isNaN(at.getTime()) ? "Pick a day and time." : act("group_event_add", { g: id, title_: String(f.get("title")), about_: String(f.get("about")), place_: String(f.get("place")), at_: at.toISOString() }); }}><Line label="What is it?" name="title" required minLength={2} maxLength={80} placeholder="Friday jam" /><Line label="Day and time" name="at" type="datetime-local" required /><Line label="Where? (optional)" name="place" maxLength={120} placeholder="A venue, or online" /><Words label="Anything else? (optional)" name="about" maxLength={500} /></Sheet>}
  </section>;
}
