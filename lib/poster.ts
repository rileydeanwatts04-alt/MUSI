// Turns a drawing into a file people can keep, or hand to their phone's share menu.
export const clean = (s: string) => s.replace(/[^\p{L}\p{N} ._-]/gu, "").trim();
export const toFile = (c: HTMLCanvasElement) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png"));
export async function savePicture(c: HTMLCanvasElement, name: string) { const a = document.createElement("a"); a.href = URL.createObjectURL(await toFile(c)); a.download = `${clean(name)}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
export const canShare = () => typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File([], "a.png", { type: "image/png" })] });
export const share = async (c: HTMLCanvasElement, name: string) => navigator.share({ files: [new File([await toFile(c)], `${clean(name)}.png`, { type: "image/png" })], title: name });
export const loadPicture = (src: string) => new Promise<HTMLImageElement | null>((ok) => { if (!src) return ok(null); const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
