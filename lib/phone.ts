// Things that only matter inside the phone apps. On a computer none of this does anything.
type Android = { start: (name: string, type: string) => number; put: (id: number, part: string) => void; done: (id: number) => void };
type Shell = { platform: "ios" | "android" };
type W = Window & { MusiPhone?: Android; MusiApp?: Shell; ReactNativeWebView?: { postMessage: (m: string) => void }; Capacitor?: { getPlatform?: () => string } };
const w = () => (typeof window === "undefined" ? undefined : (window as W));
export const android = () => w()?.MusiPhone;
// Musi open inside the iPhone or Android app, which looks after signing in, the menu, updates and music.
export const inApp = () => !!w()?.MusiApp;
export const tell = (m: object) => w()?.ReactNativeWebView?.postMessage(JSON.stringify(m));
export const iphone = () => w()?.MusiApp?.platform === "ios" || w()?.Capacitor?.getPlatform?.() === "ios";
// Musi opened in a normal browser, from its web address.
export const web = () => /^https?:$/.test(w()?.location.protocol ?? "") && !android() && !inApp() && !w()?.Capacitor;
export async function startWeb(build: number) {
  if (!web() || !("serviceWorker" in navigator)) return;
  try { const r = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }); (await navigator.serviceWorker.ready, r.active)?.postMessage({ started: String(build) }); } catch {}
}
const base64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => no(r.error); r.readAsDataURL(b); });
// Phone web views ignore download links, so files are handed to the phone instead.
export function startPhone() {
  // The song's name on the lock screen, and only one song at a time.
  if (iphone() && "mediaSession" in navigator) document.addEventListener("play", (e) => {
    const a = e.target as HTMLMediaElement; if (!(a instanceof HTMLAudioElement) || a.srcObject || !a.src) return; const box = a.closest("article"), who = box?.querySelector("header a.truncate")?.textContent ?? "Musi", words = box?.querySelector("p.whitespace-pre-wrap")?.textContent?.split("\n")[0].slice(0, 80);
    navigator.mediaSession.metadata = new MediaMetadata({ title: words || `Song by ${who}`, artist: who, album: "Musi", artwork: [{ src: `${location.origin}/icons/512.png`, sizes: "512x512", type: "image/png" }] });
    navigator.mediaSession.setActionHandler("play", () => { a.play().catch(() => {}); }); navigator.mediaSession.setActionHandler("pause", () => a.pause());
  }, true);
  const shell = android(); if (!shell && !iphone() && !inApp()) return;
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download || !/^(blob|data):/.test(this.href)) return click.call(this);
    const name = this.download, got = fetch(this.href).then((r) => r.blob());
    got.then(async (b) => {
      if (shell) { const id = shell.start(name, b.type || "application/octet-stream"), step = 3 * 262144; for (let i = 0; i < b.size; i += step) shell.put(id, await base64(b.slice(i, i + step))); shell.done(id); }
      else if (inApp()) tell({ type: "file", name, mime: b.type, data: await base64(b) });
      else await navigator.share({ files: [new File([b], name, { type: b.type })] });
    }).catch((e) => { if ((e as Error).name !== "AbortError") alert("That couldn’t be saved. Try again."); });
  };
}
