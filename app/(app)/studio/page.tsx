"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Projects from "@/components/Projects";
import Editor from "@/components/studio/Editor";
import PresetGrid from "@/components/studio/PresetGrid";
import Tunio from "@/components/studio/Tunio";
import { useStudio } from "@/lib/store";

function Studio() {
  const id = useSearchParams().get("id"), router = useRouter(), s = useStudio(), last = s.projects[0];
  if (id) return <Editor key={id} id={id} />;
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <Tunio />
      <div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h2 className="text-2xl font-bold">Quick studio in Musi <span className="rounded-full bg-purple/25 px-3 py-1 align-middle text-sm text-purple">Beta</span></h2><p className="text-slate-300">Pick a preset and change anything, or start with a blank project.</p></div>
        {last && <button className="chip !px-5 !py-2" onClick={() => router.push(`/studio?id=${last.id}`)}>Continue “{last.name.slice(0, 30)}”</button>}<button className="chip !bg-purple !px-5 !py-2" onClick={() => router.push(`/studio?id=${s.newProject()}`)}>Blank project</button></div>
      <PresetGrid action="Open in Studio" onUse={(b) => router.push(`/studio?id=${s.start(b)}`)} />
      <section className="glass space-y-2 p-5"><h2 className="text-lg font-semibold">Your projects</h2><Projects /></section>
    </main>
  );
}
export default function Page() { return <Suspense><Studio /></Suspense>; }
