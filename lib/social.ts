import { AtSign, AudioLines, Camera, CirclePlay, Cloud, Disc3, Globe, Music2, Music4, ThumbsUp, Tv, type LucideIcon } from "lucide-react";
import type { Item } from "./premium";
// The place a link goes is worked out from its address, never from what someone typed, so a button can't pretend to be Instagram.
export type Place = { id: string; name: string; icon: LucideIcon; colour: string; hosts: string[]; to?: (u: string) => string; hint: string };
export const PLACES: Place[] = [
  { id: "instagram", name: "Instagram", icon: Camera, colour: "linear-gradient(135deg,#7c3aed,#db2777 55%,#c2410c)", hosts: ["instagram.com"], to: (u) => `https://www.instagram.com/${u}`, hint: "Username or link" },
  { id: "tiktok", name: "TikTok", icon: Music2, colour: "linear-gradient(135deg,#0f172a,#0f172a 60%,#0e7490)", hosts: ["tiktok.com"], to: (u) => `https://www.tiktok.com/@${u}`, hint: "Username or link" },
  { id: "youtube", name: "YouTube", icon: CirclePlay, colour: "#b91c1c", hosts: ["youtube.com", "youtu.be"], to: (u) => `https://www.youtube.com/@${u}`, hint: "Channel name or link" },
  { id: "spotify", name: "Spotify", icon: AudioLines, colour: "#166534", hosts: ["spotify.com"], hint: "Link to your artist page" },
  { id: "soundcloud", name: "SoundCloud", icon: Cloud, colour: "#c2410c", hosts: ["soundcloud.com"], to: (u) => `https://soundcloud.com/${u}`, hint: "Username or link" },
  { id: "apple", name: "Apple Music", icon: Music4, colour: "#be123c", hosts: ["music.apple.com"], hint: "Link to your artist page" },
  { id: "bandcamp", name: "Bandcamp", icon: Disc3, colour: "#0e7490", hosts: ["bandcamp.com"], to: (u) => `https://${u}.bandcamp.com`, hint: "Name or link" },
  { id: "facebook", name: "Facebook", icon: ThumbsUp, colour: "#1d4ed8", hosts: ["facebook.com", "fb.com"], to: (u) => `https://www.facebook.com/${u}`, hint: "Page name or link" },
  { id: "x", name: "X", icon: AtSign, colour: "#27272a", hosts: ["x.com", "twitter.com"], to: (u) => `https://x.com/${u}`, hint: "Username or link" },
  { id: "twitch", name: "Twitch", icon: Tv, colour: "#7e22ce", hosts: ["twitch.tv"], to: (u) => `https://www.twitch.tv/${u}`, hint: "Username or link" },
];
export const SITE = { name: "Website", icon: Globe, colour: "#4c1d95" };
export const placeOf = (url = "") => { try { const u = new URL(url), h = u.hostname.toLowerCase(); return u.username ? undefined : PLACES.find((p) => p.hosts.some((x) => h === x || h.endsWith(`.${x}`))); } catch { return undefined; } };
// Turns "@name", "name" or a pasted link into a safe address, or says what's wrong.
export function toLink(p: Place, text: string): { url: string } | { error: string } {
  const t = text.trim(), name = t.replace(/^@/, "");
  if (/^https?:\/\//i.test(t) || p.hosts.some((h) => t.toLowerCase().includes(`${h}/`)) || (p.id === "bandcamp" && /\.bandcamp\.com/i.test(t))) { const url = t.replace(/^http:/i, "https:").replace(/^(?!https:)/i, "https://"); return placeOf(url)?.id === p.id && url.length <= 300 && !/[\s"<>]/.test(url) ? { url } : { error: `That isn’t a ${p.name} link.` }; }
  if (!p.to) return { error: `Paste the full link from ${p.name}.` };
  return /^[\p{L}\p{N}._-]{1,60}$/u.test(name) ? { url: p.to(encodeURIComponent(name)) } : { error: `Check your ${p.name} name.` };
}
export const splitLinks = (l: Item[]) => { const mine: Record<string, string> = {}, rest: Item[] = []; l.forEach((x) => { const p = placeOf(x.url); if (p && !mine[p.id]) mine[p.id] = x.url!; else rest.push(x); }); return { mine, rest }; };
