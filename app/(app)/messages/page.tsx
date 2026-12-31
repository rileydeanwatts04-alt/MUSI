"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Messages from "@/components/dm/Messages";
function Page_() { const w = useSearchParams().get("with") ?? ""; return <Messages who={/^[\w-]{1,40}$/.test(w) ? w : ""} />; }
export default function Page() { return <Suspense><Page_ /></Suspense>; }
