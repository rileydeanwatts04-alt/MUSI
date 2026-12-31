"use client";
import { useRouter } from "next/navigation";
import { useStudio } from "@/lib/store";
import { button } from "./ui";
export default function Projects({ filter = "" }) {
  const { projects, open } = useStudio(), router = useRouter();
  const found = projects.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()));
  if (!found.length) return <p className="text-slate-400">No saved projects here yet. Press Save in the Studio.</p>;
  return <>{found.map((p) => <div key={p.id} className="flex justify-between"><span>{p.name} ({p.tracks.length} tracks)</span><button className={button} onClick={() => { open(p); router.push(`/studio/${p.id}`); }}>Open</button></div>)}</>;
}
