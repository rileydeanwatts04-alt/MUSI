// Things that only matter inside the phone apps. On a computer none of this does anything.
type Android = { start: (name: string, type: string) => number; put: (id: number, part: string) => void; done: (id: number) => void };
type W = Window & { MusiPhone?: Android; Capacitor?: { getPlatform?: () => string } };
const w = () => (typeof window === "undefined" ? undefined : (window as W));
export const android = () => w()?.MusiPhone;
export const iphone = () => w()?.Capacitor?.getPlatform?.() === "ios";
// Musi opened in a normal browser, from its web address.
export const web = () => /^https?:$/.test(w()?.location.protocol ?? "") && !android() && !w()?.Capacitor;
export async function startWeb(build: number) {
  if (!web() || !("serviceWorker" in navigator)) return;
  try { const r = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }); (await navigator.serviceWorker.ready, r.active)?.postMessage({ started: String(build) }); } catch {}
}
const base64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => no(r.error); r.readAsDataURL(b); });
// Phone web views ignore download links, so files are handed to the phone instead.
export function startPhone() {
  const shell = android(); if (!shell && !iphone()) return;
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download || !/^(blob|data):/.test(this.href)) return click.call(this);
    const name = this.download, got = fetch(this.href).then((r) => r.blob());
    got.then(async (b) => {
      if (shell) { const id = shell.start(name, b.type || "application/octet-stream"), step = 3 * 262144; for (let i = 0; i < b.size; i += step) shell.put(id, await base64(b.slice(i, i + step))); shell.done(id); }
      else await navigator.share({ files: [new File([b], name, { type: b.type })] });
    }).catch((e) => { if ((e as Error).name !== "AbortError") alert("That couldn’t be saved. Try again."); });
  };
}
