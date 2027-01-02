"use client";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { Spot } from "@/lib/where";
const MusiMap = dynamic(() => import("@/components/map/MusiMap"), { ssr: false });
function Inner() { const q = useSearchParams(), [a, b] = (q.get("at") ?? "").split(",").map(Number), at: Spot | null = q.get("at") && Math.abs(a) <= 85 && Math.abs(b) <= 180 ? [a, b] : null, place = q.get("place") ?? ""; return <main className="map-page h-full"><h1 className="sr-only">Map</h1><MusiMap start={{ at, place: at && /^[nwr]\d{1,14}$/.test(place) ? place : "", show: q.get("show") ?? "" }} /></main>; }
export default function Page() { return <Suspense><Inner /></Suspense>; }
