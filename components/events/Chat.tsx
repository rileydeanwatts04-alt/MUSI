"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Flag as FlagIcon, Send, Trash2 } from "lucide-react";
import Avatar from "@/components/Avatar";
import { PlusBadge } from "@/components/Badges";
import Report, { type Flag } from "@/components/Report";
import { call } from "@/lib/explore";
import { db } from "@/lib/supabase";
type Msg = { id: string; author: string; name: string; avatar: string; plus: string; body: string; at: string };
export default function Chat({ id, open, shut, host }: { id: string; open: boolean; shut: string; host?: string }) {
  const [list, setList] = useState<Msg[]>([]), [me, setMe] = useState(""), [text, setText] = useState(""), [note, setNote] = useState(""), [flag, setFlag] = useState<Flag | null>(null), box = useRef<HTMLUListElement>(null);
  const load = useCallback(async () => { if (document.hidden) return; const { data } = await call<Msg[]>("event_chat", { e: id }); if (data) setList(data); }, [id]), last = list[list.length - 1]?.id;
  useEffect(() => { db!.auth.getSession().then(({ data }) => setMe(data.session?.user.id ?? "")); load(); if (!open) return; const t = setInterval(load, 4000); return () => clearInterval(t); }, [load, open]);
  useEffect(() => { const b = box.current; if (b) b.scrollTop = b.scrollHeight; }, [last]);
  return <section aria-label="Chat" className="glass flex min-h-72 flex-col gap-3 p-4"><h2 className="text-lg font-bold">Chat</h2><ul ref={box} className="max-h-96 flex-1 space-y-3 overflow-y-auto">{list.map((m) => <li key={m.id} className="flex items-start gap-2"><Avatar src={m.avatar || undefined} name={m.name} className="h-8 w-8" /><p className="min-w-0 flex-1 break-words"><Link href={`/user?id=${m.author}`} className="mr-1.5 inline-flex items-center gap-1.5 font-bold hover:underline">{m.name}<PlusBadge tier={m.plus} /></Link>{m.author === host && <span className="mr-1.5 rounded bg-purple px-1.5 text-xs font-semibold">Host</span>}{m.body}</p>{m.author === me ? <button aria-label="Delete message" className="p-1 text-slate-500" onClick={async () => { await call("event_unsay", { m: m.id }); load(); }}><Trash2 size={14} /></button> : <button aria-label={`Report message from ${m.name}`} className="p-1 text-slate-500" onClick={() => setFlag({ kind: "eventchat", id: m.id, name: `${m.name}’s message` })}><FlagIcon size={14} /></button>}</li>)}{!list.length && <li className="text-slate-400">{open ? "Say hello." : shut}</li>}</ul>
    <p role="status" className="text-red-300 empty:hidden">{note}</p>{open && <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); const words = text.trim(); if (!words) return; const { error } = await call("event_say", { e: id, words }); setNote(error); if (!error) { setText(""); load(); } }}><input aria-label="Message" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something" className="min-w-0 flex-1 rounded-full bg-line px-4 py-2.5" /><button aria-label="Send" disabled={!text.trim()} className="rounded-full bg-purple p-3 disabled:opacity-40"><Send size={18} /></button></form>}{flag && <Report item={flag} onClose={(n) => { setFlag(null); setNote(n); }} />}</section>;
}
