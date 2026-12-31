import { create } from "zustand";
import { db } from "./supabase";
export type Kind = "release" | "task" | "campaign" | "milestone" | "contact" | "money" | "note" | "kit";
export type Rec = { id: string; kind: Kind; title: string; tag: string; day: string | null; until: string | null; done: boolean; pence: number; parent: string | null; body: string; picture: string; more: Record<string, string>; created_at: string };
export type Gig = { id: string; title: string; venue: string; town: string; starts_at: string; status: string };
export const NAMES: Record<Kind, string> = { release: "Release", task: "Task", campaign: "Campaign", milestone: "Milestone", contact: "Contact", money: "Money", note: "Note", kit: "Press kit" };
export const COLOUR: Record<string, string> = { release: "#a855f7", gig: "#f59e0b", campaign: "#db2777", task: "#0891b2", milestone: "#059669" };
type S = { ready: boolean; list: Rec[]; gigs: Gig[]; error: string; load: () => Promise<void> };
export const useUltra = create<S>()((set) => ({
  ready: false, list: [], gigs: [], error: "",
  load: async () => {
    const id = (await db!.auth.getSession()).data.session?.user.id; if (!id) return;
    const [a, b] = await Promise.all([db!.from("ultra_records").select("id,kind,title,tag,day,until,done,pence,parent,body,picture,more,created_at").order("day", { ascending: true, nullsFirst: false }).order("created_at").limit(2000), db!.from("gigs").select("id,title,venue,town,starts_at,status").eq("author", id).order("starts_at").limit(200)]);
    set({ ready: true, error: a.error?.message ?? "", ...(a.data ? { list: a.data as Rec[] } : {}), gigs: (b.data ?? []) as Gig[] });
  },
}));
export const today = () => { const d = new Date(); return iso(d); };
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shift = (day: string, n: number) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + n); return iso(d); };
export const nice = (d: string | null) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: d.slice(0, 4) === today().slice(0, 4) ? undefined : "numeric" }) : "");
export const cash = (p: number) => `${p < 0 ? "-" : ""}£${(Math.abs(p) / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// The usual jobs before a release, counted back from the day it comes out.
export const TIMELINE: [number, string][] = [[-56, "Finish the final mix and master"], [-49, "Finish the artwork"], [-42, "Upload to your distributor"], [-35, "Register the song with PRS or your collecting society"], [-28, "Pitch it to Spotify editors"], [-21, "Send it to blogs, radio and playlists"], [-14, "Announce the date and share a clip"], [-7, "Post a teaser every other day"], [0, "Release day! Post everywhere and reply to everyone"], [7, "Thank your fans and share the best reactions"]];
export async function ai(body: object): Promise<{ error?: string; text?: string; left?: number; ready?: boolean; ok?: boolean }> {
  try { const { data, error } = await db!.functions.invoke("ultra-ai", { body }); return error ? { error: "Couldn’t reach the AI. Check your internet and try again." } : data; } catch { return { error: "Couldn’t reach the AI. Check your internet and try again." }; }
}
