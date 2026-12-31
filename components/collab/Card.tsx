"use client";
import Link from "next/link";
import { Globe, Lock, UserPlus } from "lucide-react";
export type Member = { member: string; role: string; split: number; agreed: boolean; profiles: { name: string } | null };
export type Collab = { id: string; owner: string; title: string; about: string; genre: string; bpm: number; music_key: string; roles: string[]; progress: number; stage: string; goal: string; goal_date: string | null; privacy: "public" | "request" | "private"; status: string; created_at: string; updated_at: string; collab_members: Member[] };
export const FIELDS = "id,owner,title,about,genre,bpm,music_key,roles,progress,stage,goal,goal_date,privacy,status,created_at,updated_at,collab_members(member,role,split,agreed,profiles(name))";
export const PRIVACY = { public: ["Open to all", Globe, "Anyone can listen and join straight away"], request: ["Ask to join", UserPlus, "Everyone can see it, and you choose who joins"], private: ["Private", Lock, "Only people you invite can see it"] } as const;
export const ROLES = ["Vocalist", "Producer", "Songwriter", "Guitarist", "Bassist", "Drummer", "Keys", "Rapper", "Mixer"];
export default function Card({ c }: { c: Collab }) {
  const [label, Icon] = PRIVACY[c.privacy];
  return (
    <Link href={`/collaborate?id=${c.id}`} className="glass flex flex-col gap-3 p-5 hover:border-purple">
      <div className="flex items-start gap-2"><h3 className="mr-auto min-w-0 break-words text-lg font-bold">{c.title}</h3><span className="flex shrink-0 items-center gap-1 text-xs text-slate-400"><Icon size={13} />{label}</span></div>
      <p className="text-xs text-slate-400">{[c.genre, `${c.bpm} BPM`, c.music_key].filter(Boolean).join(" · ")}</p>
      {c.about && <p className="line-clamp-2 break-words text-slate-300">{c.about}</p>}
      {!!c.roles.length && <p className="flex flex-wrap gap-1.5">{c.roles.map((r) => <span key={r} className="rounded-full bg-teal/20 px-2.5 py-0.5 text-xs text-teal">Needs {r.toLowerCase()}</span>)}</p>}
      <div className="mt-auto space-y-1"><div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={c.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progress"><div className="h-full rounded-full bg-purple" style={{ width: `${c.progress}%` }} /></div><p className="text-xs text-slate-400">{c.status === "finished" ? "Finished" : c.stage || `${c.progress}% done`} · {c.collab_members.length} {c.collab_members.length === 1 ? "person" : "people"}{c.goal && ` · ${c.goal}`}</p></div>
    </Link>
  );
}
