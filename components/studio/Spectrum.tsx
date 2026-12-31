"use client";
import { useEffect, useRef } from "react";
import { levels } from "@/lib/engine";
export default function Spectrum() {
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let f = 0; const d = new Uint8Array(new ArrayBuffer(128)), g = c.current!.getContext("2d")!;
    const draw = () => { levels(d); g.clearRect(0, 0, 192, 32); g.fillStyle = `rgb(${getComputedStyle(document.documentElement).getPropertyValue("--accent")})`; for (let i = 0; i < 32; i++) { const h = Math.max(1, (d[Math.floor(1.13 ** i + i)] ?? 0) / 8); g.fillRect(i * 6, 32 - h, 4, h); } f = requestAnimationFrame(draw); };
    draw(); return () => cancelAnimationFrame(f);
  }, []);
  return <canvas ref={c} width={192} height={32} aria-hidden className="hidden h-8 w-36 xl:block" />;
}
