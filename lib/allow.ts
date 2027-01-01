import { standing } from "./alerts";
import { asks, track } from "./sfx";
import { web } from "./phone";
// Everything to do with a phone letting Musi use its camera and microphone.
export type Want = { mic: boolean; cam: boolean };
export type Stuck = Want & { why: "blocked" | "busy" | "missing" | "inside"; code: string };
const ua = () => navigator.userAgent;
// Instagram, TikTok and others open links in their own small browser, which can't do everything a real one can.
export const inside = () => { const m = web() && ua().match(/Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance|Snapchat|Twitter|LinkedInApp|Pinterest/i); return m ? ({ fban: "Facebook", fbav: "Facebook", musical_ly: "TikTok", bytedance: "TikTok", tiktok: "TikTok", instagram: "Instagram", snapchat: "Snapchat", twitter: "X", linkedinapp: "LinkedIn", pinterest: "Pinterest" } as Record<string, string>)[m[0].toLowerCase()] ?? "another app" : ""; };
export const apple = () => /iPhone|iPad|iPod/.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1);
export const droid = () => /Android/.test(ua());
// Opens the same page in the phone's real browser.
export const outside = () => { const at = location.host + location.pathname + location.search; return droid() ? `intent://${at}#Intent;scheme=https;action=android.intent.action.VIEW;end` : `x-safari-https://${at}`; };
let worked = 0, asked = { at: 0, mic: false, cam: false };
// Watches every request for the camera or microphone, so if one's refused people are shown how to fix it.
export function watchAllow() {
  const nav = navigator as Navigator & { mediaDevices?: MediaDevices & { musi?: boolean } };
  const tell = (c: MediaStreamConstraints | undefined, e: unknown) => { const at = Date.now(); asked = at - asked.at < 2000 ? { at, mic: asked.mic || !!c?.audio, cam: asked.cam || !!c?.video } : { at, mic: !!c?.audio, cam: !!c?.video }; const n = (e as Error)?.name ?? "", why: Stuck["why"] = n === "NotFoundError" || n === "OverconstrainedError" ? "missing" : n === "NotReadableError" || n === "AbortError" || n === "InvalidStateError" ? "busy" : inside() ? "inside" : "blocked";
    // Some pages try again with sound only. Only speak up if nothing worked.
    setTimeout(() => { if (worked < at && asked.at === at) dispatchEvent(new CustomEvent<Stuck>("musi-stuck", { detail: { mic: asked.mic, cam: asked.cam, why, code: n || "Unknown" } })); }, 500); };
  if (!nav.mediaDevices?.getUserMedia) { try { Object.defineProperty(nav, "mediaDevices", { configurable: true, value: { musi: true, enumerateDevices: async () => [], getUserMedia: async (c: MediaStreamConstraints) => { const e = new DOMException("Not here", "NotAllowedError"); tell(c, e); throw e; } } }); } catch { /* can't be helped here */ } return; }
  const d = nav.mediaDevices; if (d.musi) return; d.musi = true; const ask = d.getUserMedia.bind(d);
  d.getUserMedia = async (c) => { try { const s = await asks(async () => {
    try { return await ask(c); } catch (e) { const n = (e as Error).name;
      // Something was still letting go of the camera or sound. Wait a moment and ask once more.
      if (n === "InvalidStateError" || n === "AbortError" || n === "NotReadableError") { await new Promise((r) => setTimeout(r, 600)); return ask(c); }
      // This camera can't do exactly what was asked for, so take whatever it has.
      if (n === "OverconstrainedError") return ask({ audio: !!c?.audio, video: !!c?.video });
      throw e; } }); worked = Date.now(); track(s); return s; } catch (e) { tell(c, e); throw e; } };
}
// "granted", "denied", "prompt", or "" when the phone won't say.
export const may = async (what: "camera" | "microphone") => { try { return (await navigator.permissions.query({ name: what as PermissionName })).state as string; } catch { return ""; } };
export function steps(s: Want): string[] {
  const what = s.cam && s.mic ? "Camera and Microphone" : s.cam ? "Camera" : "Microphone";
  if (location.protocol === "musi:") return /Mac/.test(navigator.platform) ? ["Open System Settings, then Privacy & Security.", `Press ${what}, and turn on Musi. If it’s already on, turn it off and on again.`, "Close Musi and open it again."] : ["Open Windows Settings, then Privacy & security.", `Press ${what}, and turn on access for desktop apps.`, "Come back here and press Try again."];
  if (apple()) return standing() ? ["Open your iPhone’s Settings, tap Apps, then Safari.", `Scroll to ${what}, and choose Ask or Allow.`, "Close Musi, open it again, and tap Allow when it asks."] : ["Tap the page button beside the web address.", `Tap Website Settings (if it isn’t there, tap the three dots first), and set ${what} to Allow.`, "Come back here and tap Try again."];
  if (droid()) return standing() ? ["Press and hold the Musi icon on your home screen, then tap App info.", `Tap Permissions, and allow ${what}. If it isn’t listed, do this for Chrome instead.`, "Come back here and tap Try again."] : ["Tap the button to the left of the web address at the top.", `Tap Permissions, and turn on ${what}.`, "Come back here and tap Try again."];
  return ["Press the button to the left of the web address.", `Set ${what} to Allow.`, "Press Try again."];
}
