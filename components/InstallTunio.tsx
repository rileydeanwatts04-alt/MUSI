"use client";
import { useEffect, useState } from "react";
import { Check, Download, Music } from "lucide-react";
// Tunio's own installers, always the newest version. They come from Tunio's download page, not from Musi.
const FROM = "https://github.com/TFBCode/Tunio/releases/latest/download/", KITS = {
  win: { name: "Windows", file: "Tunio.Setup.exe", steps: ["Open Tunio.Setup when it has downloaded.", "Press Install Tunio.", "If Windows says it protected your PC, press More info, then Run anyway. It says this about new apps from small makers."] },
  mac: { name: "Mac", file: "Tunio.dmg", steps: ["Open Tunio.dmg when it has downloaded, then open Tunio inside it.", "Press Install Tunio.", "If your Mac can’t check it, go to System Settings, then Privacy & Security, and press Open Anyway next to Tunio."] } };
export default function InstallTunio() {
  const [on, setOn] = useState<"win" | "mac" | "phone">("win"), [going, setGoing] = useState<"win" | "mac" | "">(""), [note, setNote] = useState("");
  useEffect(() => { const u = navigator.userAgent; setOn(/iPhone|iPad|Android/i.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? "phone" : /Mac/.test(u) ? "mac" : "win"); }, []);
  const other = on === "win" ? "mac" : "win", link = (k: "win" | "mac", text: string, look: string) => <a href={FROM + KITS[k].file} target="_blank" rel="noopener noreferrer" className={look} onClick={() => setGoing(k)}>{text}</a>;
  const send = async () => { const url = "https://tfbcode.github.io/Tunio/"; try { if (navigator.share) return await navigator.share({ title: "Tunio", url }); await navigator.clipboard.writeText(url); setNote("Link copied. Open it on your computer."); } catch (e) { if ((e as Error).name !== "AbortError") setNote(`Open ${url} on your computer.`); } };
  return <div className="flex flex-col items-start gap-3 rounded-[24px] bg-black/25 p-5"><b className="flex items-center gap-2 text-lg"><Music size={20} />1. Make it in Tunio</b>
    {going ? <><p className="flex items-center gap-2 font-semibold"><Check size={18} />Tunio is downloading (about 100 MB)</p><ol className="list-decimal space-y-1.5 pl-5 text-white/85">{KITS[going].steps.map((s) => <li key={s}>{s}</li>)}</ol><div className="mt-auto flex flex-wrap gap-4">{link(going, "Didn’t start? Try again", "underline")}<button className="underline" onClick={() => setGoing("")}>Back</button></div></>
      : on === "phone" ? <><p className="text-white/80">Tunio runs on Windows and Mac. Send yourself the link and install it on your computer.</p><button className="mt-auto flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-[#4c1d95]" onClick={send}>Send me the link</button><p role="status" className="empty:hidden">{note}</p></>
      : <><p className="text-white/80">Free for Mac and Windows. When you’re happy, save your song as an MP3.</p><a href={FROM + KITS[on].file} target="_blank" rel="noopener noreferrer" className="mt-auto flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-[#4c1d95]" onClick={() => setGoing(on as "win" | "mac")}><Download size={18} />Install Tunio</a>{link(other, `I have ${KITS[other].name === "Mac" ? "a Mac" : "Windows"}`, "text-sm underline")}</>}</div>;
}
