import { db } from "./supabase";
export type Thing = { id: string; kind: string; title: string; about: string; pence: number; colours: string[]; sizes: string[]; on: boolean; gone: string[]; cost?: number | null };
export type Line = { id: string; kind: string; title: string; colour: string; size: string; n: number; pence: number };
export type Order = { no: number; id: string; lines: Line[]; pence: number; status: string; tracking: string; at: string };
export type Shop = { open: boolean; founder: boolean; key: boolean | null; note: string | null; items: Thing[]; mine: Order[] };
export const STATUS: Record<string, string> = { paid: "Paid", printing: "Being printed", posted: "On its way", problem: "We’re looking into it", cancelled: "Cancelled", refunded: "Refunded" };
export const shot = (id: string, colour: string) => `/merch/${id}-${colour.toLowerCase()}.webp`;
export const ask = async (body: object): Promise<{ url?: string; error?: string; note?: string }> => { const bad = { error: "Couldn’t reach the shop. Check your internet and try again." }; try { const { data, error } = await db!.functions.invoke("merch", { body }); return error ? bad : data; } catch { return bad; } };
