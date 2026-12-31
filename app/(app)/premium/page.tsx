"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Plans from "@/components/premium/Plans";
import Personalise from "@/components/premium/Personalise";
import Insights from "@/components/premium/Insights";
import ArtistTools from "@/components/premium/ArtistTools";
import { usePremium } from "@/lib/premium";
const TABS = ["Membership", "Make it yours", "Stats", "Artist"];
function Premium() {
  const q = useSearchParams().get("tab") ?? "", tab = TABS.includes(q) ? q : TABS[0], router = useRouter(), go = (t: string) => router.push(`/premium?tab=${encodeURIComponent(t)}`), ready = usePremium((s) => s.ready);
  return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6"><h1 className="text-3xl font-bold">musi+</h1><nav aria-label="musi+" className="flex gap-2 overflow-x-auto pb-1">{TABS.map((t) => <button key={t} aria-current={tab === t ? "page" : undefined} onClick={() => go(t)} className={`chip shrink-0 !px-5 !py-2 ${tab === t ? "!bg-purple" : ""}`}>{t}</button>)}</nav>
    {!ready ? <p role="status">Loading…</p> : tab === "Membership" ? <Plans go={go} /> : tab === "Make it yours" ? <Personalise go={go} /> : tab === "Stats" ? <Insights go={go} /> : <ArtistTools go={go} />}</main>;
}
export default function Page() { return <Suspense><Premium /></Suspense>; }
