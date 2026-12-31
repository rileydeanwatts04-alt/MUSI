"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { main } from "@/lib/explore";
import { canShare, loadPicture, savePicture, share } from "@/lib/poster";
import { country, flag, type Act } from "@/lib/vision";
const W = 1080, H = 1350;
async function draw(c: HTMLCanvasElement, a: Act, title: string) {
  const x = c.getContext("2d")!, face = getComputedStyle(document.body).fontFamily; await document.fonts.ready; const [photo, fl] = await Promise.all([loadPicture(a.by.avatar), loadPicture(flag(a.country))]); c.width = W; c.height = H;
  const fit = (p: HTMLImageElement, l: number, t: number, w: number, h: number) => { const pw = p.naturalWidth || 900, ph = p.naturalHeight || 600, s = Math.max(w / pw, h / ph); x.drawImage(p, l + (w - pw * s) / 2, t + (h - ph * s) / 2, pw * s, ph * s); };
  const text = (t: string, y: number, size: number, weight: number, colour: string) => { x.font = `${weight} ${size}px ${face}`; while (x.measureText(t).width > W - 120 && size > 28) x.font = `${weight} ${(size -= 2)}px ${face}`; x.fillStyle = colour; x.textAlign = "center"; x.fillText(t, W / 2, y); };
  x.fillStyle = "#120a22"; x.fillRect(0, 0, W, H); if (fl) { x.save(); x.beginPath(); x.rect(0, 0, W, 760); x.clip(); x.globalAlpha = 0.85; fit(fl, 0, 0, W, 760); x.restore(); }
  let g = x.createLinearGradient(0, 120, 0, 770); g.addColorStop(0, "rgba(18,10,34,.25)"); g.addColorStop(1, "#120a22"); x.fillStyle = g; x.fillRect(0, 0, W, 770);
  for (const [px, dx, col] of [[150, 300, "rgba(192,132,252,.20)"], [540, 0, "rgba(255,255,255,.14)"], [930, -300, "rgba(244,114,182,.20)"]] as const) { x.fillStyle = col; x.beginPath(); x.moveTo(px, -20); x.lineTo(px + dx - 190, 1000); x.lineTo(px + dx + 190, 1000); x.fill(); }
  const r = 235, cy = 520; x.fillStyle = "#120a22"; x.beginPath(); x.arc(W / 2, cy, r + 16, 0, 7); x.fill(); x.save(); x.beginPath(); x.arc(W / 2, cy, r, 0, 7); x.clip(); if (photo) fit(photo, W / 2 - r, cy - r, 2 * r, 2 * r); else { g = x.createLinearGradient(W / 2 - r, cy - r, W / 2 + r, cy + r); g.addColorStop(0, "#a855f7"); g.addColorStop(1, "#2dd4bf"); x.fillStyle = g; x.fillRect(W / 2 - r, cy - r, 2 * r, 2 * r); text(a.by.name[0]?.toUpperCase() ?? "?", cy + 80, 230, 800, "#130b22"); } x.restore();
  text("musiVISION", 150, 92, 800, "#ffffff"); text(country(a.country), 900, 128, 800, "#ffffff"); text(a.by.name, 990, 64, 700, "#e9d5ff"); text(`“${a.song}”`, 1066, 48, 500, "#cbc3da"); x.fillStyle = "#fbbf24"; x.beginPath(); x.roundRect(W / 2 - 330, 1130, 660, 92, 46); x.fill(); text("Vote on Musi", 1194, 52, 800, "#2b1500"); text(title, 1290, 34, 500, "#a99fbd");
}
export default function Poster({ a, title }: { a: Act; title: string }) {
  const c = useRef<HTMLCanvasElement>(null), [note, setNote] = useState(""), [ready, setReady] = useState(false), name = `musiVISION ${country(a.country)} ${a.by.name}`;
  useEffect(() => { if (c.current) draw(c.current, a, title).then(() => setReady(true)).catch(() => setNote("The poster didn’t draw. Close Musi and open it again.")); }, [a, title]);
  return <section className="space-y-4"><h3 className="text-2xl font-bold">The poster</h3><canvas ref={c} width={W} height={H} role="img" aria-label={`Poster for ${a.by.name}, representing ${country(a.country)}`} className="w-full max-w-sm rounded-[24px]" /><div className="flex flex-wrap gap-3"><button disabled={!ready} className={`${main} flex items-center gap-2`} onClick={() => savePicture(c.current!, name).then(() => setNote("Saved.")).catch(() => setNote("That didn’t save. Try again."))}><Download size={18} />Save poster</button>{canShare() && <button disabled={!ready} className="chip !px-6 !py-2.5" onClick={() => share(c.current!, name).catch((e) => (e as Error).name !== "AbortError" && setNote("Sharing didn’t open. Use Save instead."))}><Share2 size={18} />Share</button>}</div><p role="status" className="text-purple empty:hidden">{note}</p></section>;
}
