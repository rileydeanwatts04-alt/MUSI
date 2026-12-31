"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStudio } from "@/lib/store";
import { db } from "@/lib/supabase";
export function Blocked() {
  const [list, setList] = useState<{ blocked: string; profiles: { name: string } | null }[]>([]), [note, setNote] = useState("");
  const load = useCallback(async () => { const { data } = await db!.from("blocks").select("blocked,profiles!blocks_blocked_fkey(name)").order("created_at", { ascending: false }); setList((data ?? []) as unknown as typeof list); }, []);
  useEffect(() => { if (db) load(); }, [load]);
  return <section className="glass space-y-3 p-4"><h2 className="font-semibold">Blocked people</h2>{list.map((b) => <div key={b.blocked} className="flex items-center"><span className="mr-auto truncate">{b.profiles?.name}</span><button className="chip" onClick={async () => { const { error } = await db!.from("blocks").delete().eq("blocked", b.blocked); setNote(error?.message ?? ""); load(); }}>Unblock</button></div>)}{!list.length && <p className="text-slate-400">No one. You can block someone from their profile or the menu on a post.</p>}<p className="text-purple empty:hidden">{note}</p></section>;
}
export function DeleteAccount() {
  const [open, setOpen] = useState(false), [password, setPassword] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false), router = useRouter();
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); const user = (await db!.auth.getSession()).data.session?.user; if (!user?.email) return setNote("Sign in first."); const plan = await db!.rpc("my_premium"), sub = (plan.data as { sub?: { live: boolean; cancelling: boolean } } | null)?.sub; if (plan.error) return setNote("Couldn’t check your membership. Try again."); if (sub?.live && !sub.cancelling) return setNote("Cancel your musi+ membership first, so you aren’t charged again. It’s on the musi+ page."); if (!confirm("Delete your account for good? This can’t be undone.")) return; setBusy(true); setNote("Deleting…");
    const check = await db!.auth.signInWithPassword({ email: user.email, password }); if (check.error) { setBusy(false); return setNote("That password is wrong."); }
    // Files go first, while the account can still remove them.
    for (const bucket of ["clips", "tracks", "videos", "sing", "blind"]) for (;;) { const folder = bucket !== "blind" ? user.id : "", { data } = await db!.storage.from(bucket).list(folder, { limit: 100 }); if (!data?.length) break; const { data: gone, error } = await db!.storage.from(bucket).remove(data.map((f) => (folder ? `${folder}/${f.name}` : f.name))); if (error || !gone?.length) break; }
    const { data: collabs } = await db!.from("collabs").select("id").eq("owner", user.id); for (const c of collabs ?? []) { const { data } = await db!.storage.from("stems").list(c.id, { limit: 1000 }); if (data?.length) await db!.storage.from("stems").remove(data.map((f) => `${c.id}/${f.name}`)); }
    const { error } = await db!.rpc("delete_my_account"); if (error) { setBusy(false); return setNote(error.message); }
    await db!.auth.signOut({ scope: "local" }); try { ["musi-v2", "musi-auth", "musi-saved", "musi-presets", "musi-spot"].forEach((k) => localStorage.removeItem(k)); indexedDB.deleteDatabase("musi-audio"); } catch {} useStudio.setState({ projects: [], posts: [], me: { name: "You", bio: "" } }); router.replace("/home");
  };
  return <section className="glass space-y-3 p-4"><h2 className="font-semibold">Delete my account</h2><p className="text-slate-300">This removes your profile, posts, songs, videos, comments, messages, tickets and the collabs and groups you own. Projects on this device go too.</p>{open ? <form onSubmit={go} className="flex flex-wrap gap-2"><input type="password" required autoComplete="current-password" aria-label="Your password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} className="min-w-0 flex-1 rounded-lg bg-line px-3" /><button disabled={busy} className="chip !bg-red-700">Delete for good</button><button type="button" className="chip" onClick={() => setOpen(false)}>Cancel</button></form> : <button className="chip !bg-red-700" onClick={() => setOpen(true)}>Delete my account</button>}<p role="status" className="text-purple empty:hidden">{note}</p></section>;
}
