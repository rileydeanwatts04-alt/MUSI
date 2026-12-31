"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStudio } from "@/lib/store";
export default function StudioIndex() {
  const router = useRouter();
  useEffect(() => { const s = useStudio.getState(); router.replace(`/studio/${s.id || s.newProject()}`); }, [router]);
  return null;
}
