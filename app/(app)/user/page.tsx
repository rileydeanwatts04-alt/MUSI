"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ProfileView from "@/components/ProfileView";
function User() { const id = useSearchParams().get("id") ?? ""; return <ProfileView key={id} id={id} />; }
export default function Page() { return <Suspense><User /></Suspense>; }
