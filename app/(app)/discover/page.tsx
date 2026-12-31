"use client";
import { useEffect, useState } from "react";
import Blind from "@/components/discover/Blind";
import Spotlight from "@/components/discover/Spotlight";
import Twins from "@/components/discover/Twins";
export default function Discover() {
  const [tab, setTab] = useState<"Spotlight" | "Music Twins" | "Blind feedback">("Music Twins");
  useEffect(() => { if (location.search.includes("spotlight")) setTab("Spotlight"); }, []);
  return <main className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6"><h1 className="text-3xl font-bold">Discover</h1><div className="flex gap-2 overflow-x-auto">{(["Music Twins", "Spotlight", "Blind feedback"] as const).map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className={`chip !px-5 !py-2 ${tab === t ? "!bg-purple" : ""}`}>{t}</button>)}</div>{tab === "Music Twins" ? <Twins /> : tab === "Spotlight" ? <Spotlight /> : <Blind />}</main>;
}
