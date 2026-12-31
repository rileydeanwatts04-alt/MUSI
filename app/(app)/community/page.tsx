"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CommunityLive from "@/components/CommunityLive";
function Community() { const router = useRouter(), q = useSearchParams(), tag = q.get("tag") ?? "", post = q.get("post") ?? ""; return <CommunityLive post={/^[\w-]{1,40}$/.test(post) ? post : ""} tag={tag} clear={() => router.replace("/community")} />; }
export default function Page() { return <Suspense><Community /></Suspense>; }
