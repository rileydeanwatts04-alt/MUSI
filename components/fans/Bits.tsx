"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";
import Avatar from "@/components/Avatar";
import { fitImage } from "@/lib/image";
import { field, main, useCall, type Artist } from "@/lib/explore";
export type Who = { id: string; name: string; avatar: string };
export type Club = { by: Artist; name: string; about: string; colour: string; requests: boolean; letters: boolean; members: number; in: boolean };
export type Mine = { name: string; about: string; colour: string; requests: boolean; letters: boolean; members: number };
export type Clubs = { me: string; mine: Mine | null; clubs: Club[] };
export const INK: Record<string, string> = { purple: "#6d28d9", pink: "#be185d", teal: "#0f766e", amber: "#b45309", blue: "#1d4ed8", red: "#b91c1c" };
export const useClubs = () => useCall<Clubs>("club_list");
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;
export const day = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export const Person = ({ p, children }: { p: Who; children?: React.ReactNode }) => <div className="flex min-w-0 items-center gap-3"><Avatar src={p.avatar || undefined} name={p.name} className="h-10 w-10 shrink-0" /><div className="min-w-0"><Link href={`/user?id=${p.id}`} className="block truncate font-semibold hover:underline">{p.name}</Link>{children && <div className="text-slate-400">{children}</div>}</div></div>;
export const Say = ({ children }: { children: React.ReactNode }) => <p role="status" className="font-semibold text-purple empty:hidden">{children}</p>;
// A form in a window. It stays open and says why if it didn't save.
export function Sheet({ title, go, save, onClose, children }: { title: string; go: string; save: (f: FormData) => Promise<string>; onClose: () => void; children: React.ReactNode }) {
  const [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  return <div role="dialog" aria-modal aria-label={title} className="fixed inset-0 z-[80] overflow-y-auto bg-black/70 p-3 sm:p-6" onKeyDown={(e) => e.key === "Escape" && onClose()}><form className="mx-auto max-w-xl space-y-4 rounded-2xl border border-white/10 bg-[#130c20] p-5 sm:p-7" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); const bad = await save(f); setBusy(false); if (bad) setNote(bad); else onClose(); }}><h2 className="break-words text-2xl font-bold">{title}</h2>{children}<p role="alert" className="text-red-300 empty:hidden">{note}</p><div className="flex gap-2"><button disabled={busy} className={main}>{go}</button><button type="button" className="chip !px-5" onClick={onClose}>Cancel</button></div></form></div>;
}
export const Line = ({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => <label className="block font-semibold">{label}<input className={field} {...p} /></label>;
export const Words = ({ label, ...p }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <label className="block font-semibold">{label}<textarea rows={3} className={field} {...p} /></label>;
export function Picture({ value, onPick }: { value: string; onPick: (v: string) => void }) {
  const [note, setNote] = useState("");
  return <div className="space-y-2">{value && <img src={value} alt="Your picture" className="max-h-56 rounded-2xl" />}<div className="flex flex-wrap items-center gap-3"><label className="chip cursor-pointer !px-4"><ImagePlus size={17} />{value ? "Change picture" : "Add a picture"}<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { onPick(await fitImage(f)); setNote(""); } catch { setNote("Try a JPG or PNG picture."); } }} /></label>{value && <button type="button" className="text-slate-400 underline" onClick={() => onPick("")}>Take it off</button>}</div><p role="alert" className="text-red-300 empty:hidden">{note}</p></div>;
}
export const Chips = <T extends string>({ label, list, value, onPick, tabs }: { tabs?: boolean; label: string; list: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) => <div role="group" aria-label={label} className={`flex gap-2 overflow-x-auto pb-1 ${tabs ? "tabs" : ""}`}>{list.map(([k, n]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)} className={`chip shrink-0 !px-4 !py-2 ${value === k ? "!bg-purple font-semibold" : ""}`}>{n}</button>)}</div>;
// Shown where a room needs a club first.
export function NoClub({ words }: { words: string }) { const router = useRouter(); return <div className="glass space-y-3 p-6 text-center"><p className="text-slate-300">{words}</p><button className={main} onClick={() => router.push("/discover?tab=clubs")}>Go to Fan Clubs</button></div>; }
