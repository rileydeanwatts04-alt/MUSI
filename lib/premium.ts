import { create } from "zustand";
import { db } from "./supabase";
export type Tier = "" | "plus" | "artist" | "ultra";
export type Item = { title: string; year?: string; kind?: string; url?: string };
export type Style = { theme: string; colour: string; colours: string[]; font: string; frame: string; ring: string[]; speed: number; bubble: string; look: string; bell: string; headline: string; releases: Item[]; wins: Item[]; links: Item[] };
export type Sub = { tier: Tier; next: Tier | null; status: string; amount: number; ends: string; cancelling: boolean; live: boolean };
export type Plan = { id: "plus" | "artist" | "ultra"; name: string; tagline: string; benefits: string[]; price: number; selling: boolean };
type State = { ready: boolean; tier: Tier; ultra: boolean; free: boolean; gift: { tier: Tier; until: string | null } | null; sub: Sub | null; style: Style | null; pins: string[]; early: string[]; load: () => Promise<void> };
export const BLANK: Style = { theme: "", colour: "", colours: [], font: "", frame: "", ring: [], speed: 2, bubble: "", look: "", bell: "", headline: "", releases: [], wins: [], links: [] };
// What the server says this member has. Nothing here can unlock anything: the database checks every action again.
export const usePremium = create<State>()((set) => ({
  ready: false, tier: "", ultra: false, free: false, gift: null, sub: null, style: null, pins: [], early: [],
  load: async () => { if (!db) return; const { data, error } = await db.rpc("my_premium"); if (!error && data) set({ ...(data as Partial<State>), ready: true }); },
}));
export const clearPremium = () => usePremium.setState({ ready: false, tier: "", ultra: false, free: false, gift: null, sub: null, style: null, pins: [], early: [] });
// Asks the payment service to do something. Card details only ever go to Stripe.
export async function pay(job: string, more: object = {}): Promise<{ error?: string; url?: string; ready?: boolean; charges?: boolean; payouts?: boolean; key?: boolean; hook?: boolean; live?: boolean; today?: number; now?: boolean; ok?: boolean }> {
  try { const { data, error } = await db!.functions.invoke("premium", { body: { do: job, ...more } }); return error ? { error: "Couldn’t reach the payment service. Check your internet and try again." } : data; } catch { return { error: "Couldn’t reach the payment service. Check your internet and try again." }; }
}
export const pounds = (p: number) => `£${(p / 100).toFixed(2)}`;
export const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export const tierName = (t: string) => (t === "ultra" ? "musi ULTRA" : t === "artist" ? "musi+ Artist" : "musi+");
export const track = (what: "visit" | "play" | "gig_view" | "gig_save" | "gig_ticket", refs: string[]) => { if (refs.length) db?.rpc("track", { what, refs }).then(() => {}); };
export const THEMES: [string, string, boolean][] = [["", "Classic", false], ["aurora", "Aurora", false], ["velvet", "Velvet", false], ["stardust", "Stardust", false], ["neon", "Neon grid", false], ["gold", "Gold record", false], ["ocean", "Deep sea", false], ["stage", "Stage lights", true], ["vinyl", "Vinyl", true], ["custom", "Your two colours", true]];
export const COLOURS: [string, string, string][] = [["", "Classic", ""], ["violet", "Violet", "#c084fc"], ["rose", "Rose", "#fb7185"], ["sky", "Sky", "#38bdf8"], ["mint", "Mint", "#34d399"], ["amber", "Amber", "#fbbf24"], ["coral", "Coral", "#fb923c"]];
export const FONTS: [string, string][] = [["", "Classic"], ["serif", "Elegant"], ["mono", "Typewriter"], ["wide", "Wide"]];
export const FRAMES: [string, string][] = [["", "Classic"], ["glow", "Glow"], ["spin", "Spinning"], ["gold", "Gold"]];
export const BUBBLES: [string, string][] = [["", "Classic"], ["aurora", "Aurora"], ["gold", "Gold"], ["neon", "Neon"], ["rose", "Rose"]];
export const APP_LOOKS: [string, string][] = [["", "Use my settings"], ["aurora", "Moving aurora"], ["velvet", "Velvet"], ["gold", "Black and gold"]];
export const BELLS: [string, string][] = [["", "Classic"], ["glow", "Glow"], ["bounce", "Bounce"], ["neon", "Neon"]];
export const STICKERS = ["yay", "wow", "sing", "cheer", "aww", "wink", "wave", "think", "sleep"];
export const stickerIn = (t: string) => t.match(/^\[\[sticker:([a-z]+)\]\]$/)?.[1];
export const themeStyle = (s?: Partial<Style> | null) => (s?.theme === "custom" && s.colours?.length === 2 ? { background: `linear-gradient(150deg,${s.colours[0]},${s.colours[1]})` } : undefined);
export const tint = (s?: Partial<Style> | null) => COLOURS.find(([id]) => id === s?.colour)?.[2] || undefined;
// Colours and speed for the spinning frame, as CSS. A small photo in a feed gets them as one short text, "colours|speed".
export const ringStyle = (ring?: string[], speed = 2) => ({ ...(ring && ring.length > 1 ? { "--ring": `conic-gradient(${[...ring, ring[0]].join(",")})` } : {}), "--spin": `${[9, 5, 2.2][speed - 1] ?? 5}s` }) as React.CSSProperties;
export const haloStyle = (h: string) => { const [c, s] = h.split("|"); return ringStyle(c ? c.split(",") : [], Number(s)); };
