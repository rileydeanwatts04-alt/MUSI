import { create } from "zustand";
// How each person likes to read and use Musi. Kept on this device, and it works before signing in.
export type Access = { font: "" | "dyslexic" | "clear" | "easy"; size: number; space: 0 | 1 | 2; bold: boolean; contrast: boolean; still: boolean; calm: boolean; links: boolean; big: boolean; tint: string; ruler: boolean; listen: boolean; rate: number; mascot: boolean };
export const PLAIN: Access = { font: "", size: 100, space: 0, bold: false, contrast: false, still: false, calm: false, links: false, big: false, tint: "", ruler: false, listen: false, rate: 1, mascot: true };
export const KEY = "musi-access", SIZES = [100, 115, 130, 150, 175];
export const TINTS: [string, string][] = [["", "None"], ["#ffe9b0", "Cream"], ["#ffd0b0", "Peach"], ["#ffc4dd", "Pink"], ["#c2e7ff", "Blue"], ["#c4f5d0", "Green"], ["#fff59a", "Yellow"]];
export const FONTS: [Access["font"], string, string][] = [["", "Musi", "The normal look"], ["dyslexic", "OpenDyslexic", "Each letter is heavier at the bottom"], ["clear", "Atkinson", "Made for low vision"], ["easy", "Lexend", "Wide and steady to read"]];
export const read = (): Access => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return { ...PLAIN, ...(v && typeof v === "object" ? v : {}) }; } catch { return PLAIN; } };
export function wear(a: Access) {
  const d = document.documentElement, on = (k: string, v: string | boolean) => { if (v) d.dataset[k] = v === true ? "" : v; else delete d.dataset[k]; };
  on("font", a.font); on("space", a.space ? String(a.space) : ""); on("bold", a.bold); on("contrast", a.contrast); on("still", a.still); on("calm", a.calm); on("links", a.links); on("big", a.big); const size = innerWidth < 640 ? Math.min(a.size, 140) : innerWidth < 1100 ? Math.min(a.size, 160) : a.size; on("large", size > 100); d.style.fontSize = size === 100 ? "" : `${size}%`; if (size === 100) d.style.removeProperty("--ts"); else d.style.setProperty("--ts", String(size / 100));
}
export const useAccess = create<Access & { set: (a: Partial<Access>) => void; load: () => void }>()((set, get) => ({
  ...PLAIN, load: () => { const a = read(); wear(a); set(a); },
  set: (p) => { const { set: _s, load: _l, ...now } = get(), a: Access = { ...now, ...p }; wear(a); try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} set(a); },
}));
export const isStill = () => document.documentElement.dataset.still !== undefined || matchMedia("(prefers-reduced-motion: reduce)").matches;
// Reads aloud with the voices already on this computer or phone, so nothing you read is sent anywhere.
export const canTalk = () => typeof speechSynthesis !== "undefined";
export function talk(text: string, rate: number, done: () => void) {
  speechSynthesis.cancel(); const all = speechSynthesis.getVoices().filter((v) => v.localService && v.lang.startsWith("en")), voice = all.find((v) => v.lang === "en-GB") ?? all[0];
  const parts = (text.replace(/\s+/g, " ").match(/[^.!?]{1,220}(?:[.!?]+|\s|$)/g) ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 400); if (!parts.length) return done();
  parts.forEach((s, i) => { const u = new SpeechSynthesisUtterance(s); if (voice) u.voice = voice; u.lang = voice?.lang ?? "en-GB"; u.rate = rate; if (i === parts.length - 1) { u.onend = done; u.onerror = done; } speechSynthesis.speak(u); });
}
