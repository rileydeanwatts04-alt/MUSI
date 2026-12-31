"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CommunityLive from "@/components/CommunityLive";
function Community() { const router = useRouter(), tag = useSearchParams().get("tag") ?? ""; return <CommunityLive tag={tag} clear={() => router.replace("/community")} />; }
export default function Page() { return <Suspense><Community /></Suspense>; }
